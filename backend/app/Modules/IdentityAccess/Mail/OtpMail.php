<?php

namespace App\Modules\IdentityAccess\Mail;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use DateTimeInterface;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OtpMail extends Mailable
{
    use Queueable, SerializesModels;

    private string $title;

    private string $description;

    /**
     * Initializes the Arabic OTP Mailable with purpose-specific Arabic title and description text.
     */
    public function __construct(
        private string $otp,
        OtpPurpose $purpose,
        private DateTimeInterface $expiresAt
    ) {
        // Select the Arabic email subject/heading and description matching the OTP purpose.
        [$this->title, $this->description] = match ($purpose) {
            // Registration email confirmation copy.
            OtpPurpose::EmailVerification => ['تأكيد عنوان بريدك الإلكتروني', 'أدخل رمز التحقق التالي لتأكيد بريدك الإلكتروني وتفعيل حسابك على منصة SIM.'],
            // Password recovery copy.
            OtpPurpose::PasswordRecovery => ['إعادة تعيين كلمة المرور', 'استخدم رمز التحقق التالي لإعادة تعيين كلمة المرور الخاصة بحسابك.'],
            // Email change confirmation copy.
            OtpPurpose::EmailChange => ['تأكيد تغيير البريد الإلكتروني', 'أدخل رمز التحقق التالي لمتابعة عملية تغيير بريدك الإلكتروني.'],
            // Phone number change confirmation copy.
            OtpPurpose::PhoneNumberChange => ['تأكيد تغيير رقم الهاتف', 'أدخل رمز التحقق التالي لتأكيد عملية تغيير رقم هاتفك.'],
            // Privileged login verification copy.
            OtpPurpose::LoginVerification => ['تأكيد تسجيل الدخول', 'استخدم رمز التحقق التالي لإكمال تسجيل الدخول إلى حسابك.'],
            // Owner sensitive operation verification copy.
            OtpPurpose::SensitiveOperation => ['تأكيد العملية الحساسة', 'استخدم رمز التحقق التالي لتأكيد العملية التي طلبت تنفيذها.'],
        };
    }

    /**
     * Builds the email envelope with the Arabic subject matching the OTP purpose.
     *
     * @return Envelope Laravel mail Envelope instance.
     */
    public function envelope(): Envelope
    {
        // Create the mail Envelope with the purpose-specific Arabic title as the subject.
        return new Envelope(subject: $this->title);
    }

    /**
     * Configures the Blade view ('emails.identity-access.otp') and passes title, description, otp, and expiresAt.
     *
     * @return Content Laravel mail Content instance.
     */
    public function content(): Content
    {
        // Return the Blade Content object with the Arabic copy, 6-digit OTP, and expiration timestamp.
        return new Content(
            // RTL Arabic HTML email template.
            view: 'emails.identity-access.otp',
            // Template variables rendered inside the email body.
            with: [
                // Arabic heading text.
                'title' => $this->title,
                // Arabic instruction text.
                'description' => $this->description,
                // 6-digit OTP code string.
                'otp' => $this->otp,
                // Expiration DateTime formatted in Cairo timezone inside the template.
                'expiresAt' => $this->expiresAt,
            ],
        );
    }
}
