import LocationAndCityService from "../services/locationAndCity.service";
import { CreateLocationAndCityDto } from "../Dto/LocationAndCity/locationandcity.dto";
import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import { page } from "pdfkit";

class LocationAndCityController {
    async createLocationAndCity(req: Request, res: Response) {
        try {
            const dto = req?.body as CreateLocationAndCityDto;
            const locationAndCity: any = await LocationAndCityService.createLocationAndCityService(dto);

            if (locationAndCity?.success) {
                const updatedData = JSON.stringify(locationAndCity?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City Created Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(locationAndCity?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async updateLocationAndCity(req: Request, res: Response) {
        try {
            const dto = req?.body as CreateLocationAndCityDto;
            const locationAndCity: any = await LocationAndCityService.updateLocationAndCityService(BigInt(req?.params?.id), dto);

            if (locationAndCity?.success) {
                const updatedData = JSON.stringify(locationAndCity?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City Updated Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(locationAndCity?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async deleteLocationAndCity(req: Request, res: Response) {
        try {
            const locationAndCity: any = await LocationAndCityService.deleteLocationAndCityService(BigInt(req?.params?.id));

            if (locationAndCity?.success) {
                const updatedData = JSON.stringify(locationAndCity?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City Deleted Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(locationAndCity?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };


    async getLocationAndCity(req: Request, res: Response) {
        try {
            const { search, page, rowsPerPage } = req?.body;
            const locationAndCity: any = await LocationAndCityService.getLocationAndCitiesService(search, page, rowsPerPage);

            if (locationAndCity?.success) {
                const updatedData = JSON.stringify(locationAndCity?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City", JSON.parse(updatedData), res, false);
            } else {
                __error(locationAndCity?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async getLocationAndCityById(req: Request, res: Response) {
        try {
            const locationAndCity: any = await LocationAndCityService.getLocationAndCityByIdService(BigInt(req?.params?.id));

            if (locationAndCity?.success) {
                const updatedData = JSON.stringify(locationAndCity?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City", JSON.parse(updatedData), res, false);
            } else {
                __error(locationAndCity?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };
}

export default new LocationAndCityController;
