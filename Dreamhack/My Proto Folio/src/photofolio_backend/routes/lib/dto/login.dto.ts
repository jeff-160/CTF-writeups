import { IsString, MinLength } from 'class-validator';

export class LoginDto {
    @IsString()
    user: string;

    @IsString()
    @MinLength(8, { message: 'Password must be at least 8 characters long' })
    pass: string;
}

