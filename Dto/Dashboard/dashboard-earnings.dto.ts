import { IsDateString, IsOptional } from "class-validator"

export class GraphDto {

    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;
}