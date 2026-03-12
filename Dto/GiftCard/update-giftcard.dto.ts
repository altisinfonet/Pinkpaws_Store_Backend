import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class UpdateGiftCardDto {
    @IsString()
    @IsOptional()
    code: string;

    @IsOptional()
    @IsString()
    desc?: string;

    @IsNumber()
    @Min(1)
    @IsOptional()
    amount: number;

    @IsNumber()
    @Min(1)
    @IsOptional()
    balance: number;

    @IsNumber()
    @Min(1)
    @IsOptional()
    min_order_value: number;


    @IsOptional()
    @IsNumber()
    status?: number;

    @IsBoolean()
    @IsOptional()
    redeemed?: boolean;

    @IsOptional()
    @IsNumber()
    expire_at: string

}