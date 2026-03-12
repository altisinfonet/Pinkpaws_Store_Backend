

import { IsDateString, IsNumber, IsOptional, IsString } from "class-validator";

export class PaginationDto {
    @IsNumber()
    @IsOptional()
    page: number;

    @IsOptional()
    @IsNumber()
    rowsPerPage?: number;

    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsNumber()
    status?: number;

    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;

}
