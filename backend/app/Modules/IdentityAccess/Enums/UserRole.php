<?php

namespace App\Modules\IdentityAccess\Enums;

enum UserRole: string
{
    case Owner = 'owner';
    case Admin = 'admin';
    case Student = 'student';
}
