import { IsBoolean, IsNotEmpty, IsString } from "class-validator";

export class CreateLocationAndCityDto {

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsBoolean()
    not_location: boolean;

}
