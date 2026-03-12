import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";

class DeviceInfoDto {
    @IsString()
    @IsOptional()
    os?: string;

    @IsString()
    @IsOptional()
    device_type?: string;

    @IsString()
    @IsOptional()
    browser?: string;

    @IsString()
    @IsOptional()
    browser_version?: string;

    @IsString()
    @IsOptional()
    userAgent?: string;
}


export class CreateOrderDto {

    @IsString()
    @IsNotEmpty()
    payment_method: string;

    @IsBoolean()
    @IsOptional()
    wallet: boolean;

    @IsNumber()
    @IsNotEmpty()
    billing_id: number;

    @IsOptional()
    @IsNotEmpty()
    shipping_id: number;

    @IsString()
    @IsOptional()
    coupon_id?: number;

    @IsBoolean()
    @IsOptional()
    giftcard: boolean;

    @ValidateNested()
    @IsOptional()
    device_info?: DeviceInfoDto;

}

