import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import BrandService from "../services/popular_brands.service";
import { serviceResponse } from "../type/common.type";


class BrandsController {
    constructor() { }

    async updateHomepagePopularBrands(req: Request, res: Response) {
        try {
            const serviceRes: any = await BrandService.updateHomepagePopularBrandsService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Popular brands updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getPopularBrands(req: Request, res: Response) {
        try {
            const serviceRes: any = await BrandService.getPopularBrandsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Popular brands", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // client side
    async popularBrands(req: Request, res: Response) {
        try {
            // await fetchDiscountData();
            const serviceRes: serviceResponse = await BrandService.popularBrandsService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Popular brands", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
}

export default new BrandsController;