import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import FeatureService from "../services/feature_section.service";
import { serviceResponse } from "../type/common.type";
const {
    createFeatureSeactionProductService,
    updateFeatureSeactionService,
    deleteFeatureSeactionByIdService,
    getFeatureSeactionService,
    getFeatureSeactionByIdService,
    // getBestSellingsService,
    createFeatureSeactionRankService
} = FeatureService;

class FeaturedSectionController {
    constructor() { }

    async createFeatureSeactionRank(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createFeatureSeactionRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Feature Section Rank is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createFeatureSeactionProduct(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createFeatureSeactionProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Feature Section Product is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateFeatureSeaction(req: Request, res: Response) {
        try {
            // const ranking_id = req?.body?.ranking_id;
            // const updated_ranking = req?.body?.updated_ranking;

            const feature_product_id = req?.body?.feature_product_id;
            const new_product_id = req?.body.new_product_id;

            // const serviceRes: serviceResponse = await updateOfferService({ ranking_id, updated_ranking, best_selling_product_id, new_product_id });

            const serviceRes: serviceResponse = await updateFeatureSeactionService({ feature_product_id, new_product_id });
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Offer is updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async deleteFeatureSeaction(req: Request, res: Response) {
        try {
            const feature_product_id = req?.body?.feature_product_id;
            const serviceRes: serviceResponse = await deleteFeatureSeactionByIdService(feature_product_id);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Offer is deleted successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getFeatureSeaction(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getFeatureSeactionService(req.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All Offers", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getFeatureSeactionById(req: Request, res: Response) {
        try {
            const offer_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getFeatureSeactionByIdService(offer_id);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Offer Details", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async updateHomepageFeatureProducts(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await FeatureService.updateHomepageFeatureProductsService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Feature Products updated successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getFeatureProducts(req: Request, res: Response) {
        try {
            const serviceRes: any = await FeatureService.getFeatureProductsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page Feature products", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    async featureProducts(req: Request, res: Response) {
        try {
            const userId: bigint = res?.locals?.userData?.id;
            const serviceRes: any = await FeatureService.featureProductsService(req?.body, userId);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page Feature products", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }


    // // client side
    // async getOffers(req: Request, res: Response) {
    //     try {
    //         const serviceRes: serviceResponse = await getOffersService(req?.body);
    //         if (serviceRes?.error) {
    //             return __error(serviceRes.error, res);
    //         }
    //         const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
    //             return typeof value === 'bigint' ? value = value.toString() : value
    //         })
    //         __success("All Offers", JSON.parse(updatedData), res, false);
    //     } catch (error: any) {
    //         __error(error?.message, res);
    //     }
    // }
}

export default new FeaturedSectionController;