import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import ArrivalService from "../services/new_arrival.service";
import { serviceResponse } from "../type/common.type";
import { fetchDiscountData } from "../services/wooDiscount.service";
const { createArrivalProductService, updateArrivalService, deleteArrivalService, getArrivalService, getArrivalByIdService, getArrivalsService, createArrivalRankService } = ArrivalService;

class ArrivalController {
    constructor() { }

    async updateHomepageNewArrivals(req: Request, res: Response) {
        try {
            const serviceRes: any = await ArrivalService.updateHomepageCategoryRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home page new arrivals updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getNewArrivals(req: Request, res: Response) {
        try {
            const serviceRes: any = await ArrivalService.getNewArrivalsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page new arrivals", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async createArrivalRank(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createArrivalRankService(req?.body);

            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Arrival Rank is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createArrivalProduct(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createArrivalProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Arrival Product is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateArrival(req: Request, res: Response) {
        try {
            const ranking_id = req?.body?.ranking_id;
            const updated_ranking = req?.body?.updated_ranking;

            const new_arrival_product_id = req?.body?.best_selling_product_id;
            const new_product_id = req?.body.new_product_id;

            const serviceRes: serviceResponse = await updateArrivalService({ ranking_id, updated_ranking, new_arrival_product_id, new_product_id });
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Arrival is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteArrival(req: Request, res: Response) {
        try {
            const arrival_id = req?.body?.arrival_id;
            const serviceRes: serviceResponse = await deleteArrivalService(arrival_id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Arrival is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getArrival(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getArrivalService(req.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Arrivals", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getArrivalById(req: Request, res: Response) {
        try {
            const arrival_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getArrivalByIdService(arrival_id);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Arrival Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    // client side
    async getArrivals(req: Request, res: Response) {
        try {
            // await fetchDiscountData();
            const userId: bigint = res?.locals?.userData?.id;
            const serviceRes: serviceResponse = await ArrivalService.getArrivalsService(req?.body, userId);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Arrivals", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }
}

export default new ArrivalController;