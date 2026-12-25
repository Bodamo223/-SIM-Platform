<?php

declare(strict_types=1);

namespace App\Shared\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class ApiResponse
{
    public static function success(mixed $data, int $status = Response::HTTP_OK): JsonResponse
    {
        return response()->json(['data' => $data], $status);
    }

    /**
     * @param  array<string, list<string>>  $errors
     * @param  array<string, string>  $headers
     */
    public static function error(
        string $code,
        string $message,
        int $status,
        array $errors = [],
        array $headers = [],
    ): JsonResponse {
        $payload = ['message' => $message, 'code' => $code];

        if ($errors !== []) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $status, $headers);
    }

    public static function noContent(): Response
    {
        return response()->noContent();
    }
}
