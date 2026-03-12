import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import BestSellingService from "../services/best_selling.service";
import { serviceResponse } from "../type/common.type";
import { fetchDiscountData } from "../services/wooDiscount.service";
const { createBestSellingProductService, updateBestSellingService, deleteBestSellingByIdService, getBestSellingService, getBestSellingByIdService, getBestSellingsService, createBestSellingRankService } = BestSellingService;

class BestSellingController {
    constructor() { }

    async updateHomepageBestSellings(req: Request, res: Response) {
        try {
            const serviceRes: any = await BestSellingService.updateHomepageBestSellingsService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home page Best sellings updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getAllBestSellings(req: Request, res: Response) {
        try {
            const serviceRes: any = await BestSellingService.getAllBestSellingsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page Best selling products", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    // client side
    async getBestSellings(req: Request, res: Response) {
        try {
            // await fetchDiscountData();
            const userId: bigint = res?.locals?.userData?.id;
            const serviceRes: serviceResponse = await BestSellingService.getBestSellingsService(req?.body, userId);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Best Sellings", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createBestSellingRank(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createBestSellingRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Best Selling Rank is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createBestSellingProduct(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createBestSellingProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Best Selling Product is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateBestSelling(req: Request, res: Response) {
        try {
            const ranking_id = req?.body?.ranking_id;
            const updated_ranking = req?.body?.updated_ranking;

            const best_selling_product_id = req?.body?.best_selling_product_id;
            const new_product_id = req?.body.new_product_id;

            const serviceRes: serviceResponse = await updateBestSellingService({ ranking_id, updated_ranking, best_selling_product_id, new_product_id });
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Best Selling is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteBestSelling(req: Request, res: Response) {
        try {
            const best_selling_id = req?.body?.best_selling_id;
            const serviceRes: serviceResponse = await deleteBestSellingByIdService(best_selling_id);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Best Selling is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBestSelling(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getBestSellingService(req.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Best Sellings", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getBestSellingById(req: Request, res: Response) {
        try {
            const best_selling_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getBestSellingByIdService(best_selling_id);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Best Selling Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

}

export default new BestSellingController;