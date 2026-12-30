
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class HttpDto {
    @IsString()
    @MaxLength(15)
    url: string;

    @IsNotEmpty()
    @IsOptional()
    @MaxLength(50)
    body: string;
}

