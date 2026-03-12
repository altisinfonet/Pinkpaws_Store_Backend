import {
    ArrayNotEmpty, ArrayUnique, IsArray, IsBoolean, IsEnum,
    IsNotEmpty, IsNumber, IsOptional, IsString, Min
} from "class-validator";

export enum CouponType {
    parsentage = "parsentage",
    fixed = "fixed"
}

export enum CouponTarget {
    PRODUCT = "PRODUCT",
    CATEGORY = "CATEGORY",
    BRAND = "BRAND"
}

export class CouponDto {
    @IsString()
    @IsNotEmpty()
    code: string;

    @IsOptional()
    @IsString()
    desc?: string;

    @IsEnum(CouponType)
    type: CouponType;

    @IsNumber()
    @Min(1)
    amount: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    min_order_value: number;

    @IsNumber()
    @IsOptional()
    status_id: number;

    @IsOptional()
    @IsBoolean()
    cashback_to_wallet: boolean

    @IsOptional()
    @IsBoolean()
    for_first_order: boolean

    @IsString()
    @IsNotEmpty()
    expire_at: string

    @IsOptional()
    @IsEnum(CouponTarget)
    target: CouponTarget;

    @IsOptional()
    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique()
    @IsNumber({}, { each: true })
    target_ids?: number[];
}
