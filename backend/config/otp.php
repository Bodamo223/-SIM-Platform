<?php

return [
    'length' => 6,
    'ttl' => 300,
    'resend_cooldown' => 60,
    'max_attempts' => 5,
    'hourly_limit' => 5,
    'send_ip_hourly_limit' => 20,
    'verify_ip_limit' => 30,
    'verify_identity_limit' => 10,
    'identity_hourly_limit' => (int) env('OTP_IDENTITY_HOURLY_LIMIT'),
    'provider_hourly_limit' => (int) env('OTP_PROVIDER_HOURLY_LIMIT'),
    'retention_hours' => 24,

    'lock_ttl' => 30,
    'action_proof_ttl' => 300,
    'login_challenge_ttl' => 300,

    'hmac_key' => env('OTP_HMAC_KEY'),
];
