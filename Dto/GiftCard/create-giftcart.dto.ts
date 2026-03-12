import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGiftCardDto {
    @IsString()
    @IsNotEmpty()
    code: string;

    @IsOptional()
    @IsString()
    desc?: string;

    @IsNumber()
    @Min(1)
    amount: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    min_order_value: number;

    @IsBoolean()
    @IsOptional()
    redeemed?: boolean;

    @IsString()
    @IsNotEmpty()
    expire_at: string

}
