import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import { productResponseSchema } from "../type/product.type";
import HomeCategoryService from "../services/home_category_section.service";
import { homeServiceRespose } from "../type/home.type";

class HomeCateogryController {
    constructor() { }

    async updateHomepageCategoryRank(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await HomeCategoryService.updateHomepageCategoryRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home page category rank updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateHomepageCatCategoryRank(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await HomeCategoryService.updateHomepageCatCategoryRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home page cat category rank updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async getHomepageCategory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await HomeCategoryService.getHomepageCategoryService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page category", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getHomepageCatCategory(req: Request, res: Response) {
        try {
            const serviceRes: productResponseSchema = await HomeCategoryService.getHomepageCatCategoryService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page category", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async homePageCatCategory(req: Request, res: Response) {
        try {
            const serviceRes: homeServiceRespose = await HomeCategoryService.homePageCatCategoryService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home Page Cat category data", JSON.parse(updatedData), res, false);

        } catch (error: any) {
            __error(error, res);
        }
    }

}

export default new HomeCateogryController;