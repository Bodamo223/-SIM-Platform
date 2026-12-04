<?php

namespace App\Modules\IdentityAccess\Enums;

enum OtpPurpose: string
{
    case EmailVerification = 'email_verification';
    case PasswordRecovery = 'password_recovery';
    case EmailChange = 'email_change';
    case PhoneNumberChange = 'phone_number_change';
    case LoginVerification = 'login_verification';
    case SensitiveOperation = 'sensitive_operation';
}
