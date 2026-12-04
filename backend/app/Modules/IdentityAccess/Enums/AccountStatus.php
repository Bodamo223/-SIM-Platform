<?php

namespace App\Modules\IdentityAccess\Enums;

enum AccountStatus: string
{
    case Active = 'active';
    case Banned = 'banned';
}
