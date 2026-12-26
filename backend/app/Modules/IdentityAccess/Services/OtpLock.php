<?php

namespace App\Modules\IdentityAccess\Services;

use Closure;
use Illuminate\Cache\Lock;
use Illuminate\Contracts\Cache\LockProvider;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use LogicException;
use RuntimeException;
use Throwable;

final class OtpLock
{
    /**
     * Stores the acquired Redis Lock handle and SHA-256 lock key for ownership assertions.
     */
    private function __construct(private Lock $redis, private string $key) {}

    /**
     * Executes an OTP critical section under a two-layer lock (Redis distributed lock + MySQL GET_LOCK)
     * for the given scope, ensuring no active DB transaction exists before acquiring locks and releasing both in finally.
     *
     * @return array<string, mixed> The array returned by the $action callback.
     */
    public static function run(string $scope, Closure $action): array
    {
        // Refuse to acquire locks inside an already-open DB transaction to prevent deadlocks and lock ordering bugs.
        if (DB::transactionLevel() !== 0) {
            // Throw LogicException because callers must start OtpLock outside DB transactions.
            throw new LogicException('OTP operations require an independent transaction');
        }

        // Read the configured Redis lock TTL in seconds.
        $ttl = config('otp.lock_ttl');
        // Validate that lock_ttl is a positive integer.
        if (! is_int($ttl) || $ttl <= 0) {
            // Fail loudly on misconfigured lock TTL.
            throw new LogicException('Invalid OTP lock TTL');
        }

        // Hash the scope into a fixed 64-char key suitable for both Redis and MySQL GET_LOCK().
        $key = hash('sha256', $scope);
        // Obtain the underlying cache store for Redis locking.
        $store = Cache::store('redis')->getStore();
        // Verify the Redis cache store supports distributed locks.
        if (! $store instanceof LockProvider) {
            // Fail closed if the lock provider is unavailable.
            throw new RuntimeException('OTP lock provider unavailable');
        }
        // Create a Redis lock handle scoped to this OTP identity+purpose.
        $redis = $store->lock('otp:issue:'.$key, $ttl);
        // Attempt non-blocking acquisition of the Redis lock.
        if (! $redis instanceof Lock || ! $redis->get()) {
            // Reject concurrent overlapping requests for the same scope with 429.
            throw new OtpException(429);
        }

        try {
            // Acquire the second-layer MySQL advisory lock and execute $action.
            return (new self($redis, $key))->withDatabaseLock($action);
        } finally {
            try {
                // Always release the Redis lock when exiting the critical section.
                if (! $redis->release()) {
                    // Log if the Redis lock lease expired before release.
                    Log::error('OTP lock expired before release');
                }
            } catch (Throwable) {
                // Log Redis release errors without masking the original exception.
                Log::error('Failed to release OTP Redis lock');
            }
        }
    }

    /**
     * Acquires a non-blocking MySQL advisory lock (GET_LOCK(?, 0)), verifies Redis lock ownership,
     * executes $action, and releases the MySQL advisory lock in finally (disconnecting on release failure).
     *
     * @return array<string, mixed> The array returned by the $action callback.
     */
    // A lost Redis lease cannot grant concurrent SQL access to the same scope.
    private function withDatabaseLock(Closure $action): array
    {
        // Request a non-blocking MySQL advisory lock on the write connection (timeout = 0).
        $result = DB::selectOne('SELECT GET_LOCK(?, 0) AS acquired', [$this->key], false);
        // If MySQL reports the lock is held by another connection, reject with 429.
        if ((int) $result->acquired !== 1) {
            // Reject concurrent SQL access.
            throw new OtpException(429);
        }
        try {
            // Confirm we still own both the Redis lock and MySQL lock before running $action.
            $this->assertOwned();

            // Run the protected OTP operation and return its result.
            return $action($this);
        } finally {
            try {
                // Release the MySQL advisory lock on the same connection.
                $result = DB::selectOne('SELECT RELEASE_LOCK(?) AS released', [$this->key], false);
                // Verify MySQL confirmed the lock release.
                if ((int) $result->released !== 1) {
                    // Throw if the advisory lock was lost unexpectedly.
                    throw new RuntimeException('Lost OTP database lock');
                }
            } catch (Throwable) {
                // Log release failure and disconnect the DB session so MySQL drops any leftover session lock.
                Log::error('Failed to release OTP database lock');
                // Force-close the connection to guarantee lock cleanup.
                DB::disconnect();
            }
        }
    }

    /**
     * Verifies that both the Redis distributed lock and the MySQL advisory lock are still owned by this process/connection.
     *
     * @return void Throws RuntimeException if either lock lease was lost.
     */
    public function assertOwned(): void
    {
        // Verify our process still owns the Redis lock lease.
        if (! $this->redis->isOwnedByCurrentProcess()) {
            // Abort immediately if the Redis lease expired or was stolen.
            throw new RuntimeException('Lost OTP Redis lock');
        }
        // Also verify our MySQL connection still owns the advisory lock.
        $this->assertDatabaseLockOwnership();
    }

    /**
     * Queries MySQL IS_USED_LOCK(?) = CONNECTION_ID() to confirm the current DB connection still holds the advisory lock.
     *
     * @return void Throws RuntimeException if database lock ownership was lost.
     */
    public function assertDatabaseLockOwnership(): void
    {
        // Ask MySQL if our current connection ID is the owner of the named advisory lock.
        $result = DB::selectOne('SELECT IS_USED_LOCK(?) = CONNECTION_ID() AS owned', [$this->key], false);
        // Abort if MySQL reports the lock is no longer owned by this connection.
        if ((int) $result->owned !== 1) {
            // Throw RuntimeException to abort the transaction safely.
            throw new RuntimeException('OTP database lock ownership lost');
        }
    }
}
