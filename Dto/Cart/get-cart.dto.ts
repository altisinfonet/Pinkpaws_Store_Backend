import { IsBoolean, IsNumber, IsOptional } from "class-validator";


export class GetCartDto {

    @IsNumber()
    @IsOptional()
    coupon_id?: number;

    @IsBoolean()
    @IsOptional()
    wallet: boolean;

    @IsBoolean()
    @IsOptional()
    giftcard: boolean;

}