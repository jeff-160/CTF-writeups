import { IsEmail, IsString, Length, IsInt } from 'class-validator';

export class RegisterDto {
    @IsEmail()
    email: string;

    @IsString()
    @Length(1, 64)
    user: string;

    @IsString()
    @Length(8)
    pass: string;

    @IsString()
    @Length(1, 32)
    disp: string;

    @IsInt()
    sex: number;
}
