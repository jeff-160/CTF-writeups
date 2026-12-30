import { IsString, MaxLength, IsOptional } from 'class-validator';

export class RedisCommandDto {
    @IsString()
    @MaxLength(5)
    command: string;

    @IsString()
    key: string;

    @IsOptional()
    value?: string;
}
