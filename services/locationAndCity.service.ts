import { CreateLocationAndCityDto } from "../Dto/LocationAndCity/locationandcity.dto";
import prisma from "../util/prisma_client";
import { service_error, service_success } from "../_helpers/response.helper";

class LocationAndCityService {
    constructor() { };

    async createLocationAndCityService(createLocationAndCityDto: CreateLocationAndCityDto) {
        try {
            if (!createLocationAndCityDto?.name?.trim()) {
                return service_error("Enter a valid location name.");
            }

            const islocationExist = await prisma.locationAndCity.findFirst({
                where: {
                    name: createLocationAndCityDto.name?.toLocaleLowerCase()?.trim(),
                }
            })
            if (islocationExist) {
                return service_error("Location already exist.");
            }
            const locationAndCity = await prisma.locationAndCity.create({
                data: {
                    name: createLocationAndCityDto.name?.toLocaleLowerCase()?.trim(),
                    not_location: createLocationAndCityDto.not_location,
                },
            });
            return service_success(locationAndCity);
        } catch (error: any) {
            return service_error(error);
        }
    };

    async updateLocationAndCityService(id: bigint, updateLocationAndCityDto: CreateLocationAndCityDto) {
        try {
            const locationAndCity = await prisma.locationAndCity.update({
                where: {
                    id: id,
                },
                data: {
                    name: updateLocationAndCityDto.name?.toLocaleLowerCase()?.trim(),
                    not_location: updateLocationAndCityDto.not_location,
                },
            });
            return service_success(locationAndCity);
        } catch (error: any) {
            return service_error(error);
        }
    };

    async deleteLocationAndCityService(id: bigint) {
        try {
            const locationAndCity = await prisma.locationAndCity.delete({
                where: {
                    id: id,
                },
            });
            return service_success(locationAndCity);
        } catch (error: any) {
            return service_error(error);
        }
    };

    async getLocationAndCitiesService(search?: string, page?: number, rowsPerPage?: number) {
        try {
            const locationAndCities = await prisma.locationAndCity.findMany({
                where: {
                    name: {
                        contains: search?.toLocaleLowerCase()?.trim(),
                    },
                },
                select: {
                    id: true,
                    name: true,
                    not_location: true,
                },
                skip: (page - 1) * rowsPerPage,
                take: rowsPerPage,
            });
            const totalLocationAndCities = await prisma.locationAndCity.count({
                where: {
                    name: {
                        contains: search?.toLocaleLowerCase()?.trim(),
                    },
                },
            });
            return service_success({ locationAndCities, totalLocationAndCities });
        } catch (error: any) {
            return service_error(error);
        }
    };

    async getLocationAndCityByIdService(id: bigint) {
        try {
            const locationAndCity = await prisma.locationAndCity.findUnique({
                where: {
                    id: id,
                },
            });
            return service_success(locationAndCity);
        } catch (error: any) {
            return service_error(error);
        }
    };
};

export default new LocationAndCityService;