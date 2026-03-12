import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import OfferService from "../services/offer.service";
import { serviceResponse } from "../type/common.type";
const {
    createOfferProductService,
    updateOfferService,
    deleteOfferByIdService,
    getOfferService,
    getOfferByIdService,
    getBestSellingsService,
    createOfferRankService
} = OfferService;

class OfferController {
    constructor() { }

    async createOfferRank(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await OfferService.createOfferRankService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })

            __success("Offer Rank is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async createOfferProduct(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await createOfferProductService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes.error, res);
            }

            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Offer Product is created successfully", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async updateOffer(req: Request, res: Response) {
        try {
            // const ranking_id = req?.body?.ranking_id;
            // const updated_ranking = req?.body?.updated_ranking;

            const offer_id = req?.body?.offer_id;
            const new_product_id = req?.body.new_product_id;

            // const serviceRes: serviceResponse = await updateOfferService({ ranking_id, updated_ranking, best_selling_product_id, new_product_id });

            const serviceRes: serviceResponse = await updateOfferService({ offer_id, new_product_id });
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

    async deleteOffer(req: Request, res: Response) {
        try {
            const offer_id = req?.body?.offer_id;
            const serviceRes: serviceResponse = await deleteOfferByIdService(offer_id);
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

    async getOffer(req: Request, res: Response) {
        try {
            const serviceRes: serviceResponse = await getOfferService(req.body);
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

    async getOfferById(req: Request, res: Response) {
        try {
            const offer_id: number = +(req?.params?.id);
            // const testimonail_id: number = +(req?.body?.testimonail_id);
            const serviceRes: serviceResponse = await getOfferByIdService(offer_id);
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

    async updateHomepageOfferProducts(req: Request, res: Response) {
        try {
            const serviceRes: any = await OfferService.updateHomepageOfferProductsService(req?.body);
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("Home page Offer products updated successfullly", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getAllOfferProducts(req: Request, res: Response) {
        try {
            const serviceRes: any = await OfferService.getAllOfferProductsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page Offer products", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getDiscounts(req: Request, res: Response) {
        try {
            const serviceRes: any = await OfferService.getDiscountsService();
            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All home page discounts", JSON.parse(updatedData), res, false);
        } catch (error: any) {
            __error(error?.message, res);
        }
    }

    async getAllDiscountedProductsById(req: Request, res: Response) {
        try {
            const discount_id = req?.body?.discount_id
            const userId: bigint = res?.locals?.userData?.id;
            // const serviceRes: any = await OfferService.getAllDiscountedProductsByIdService(discount_id, req?.body);
            const serviceRes: any = await OfferService.getAllDiscountedProductsByIdService2(req?.body, discount_id, userId);

            if (serviceRes?.error) {
                return __error(serviceRes?.error, res);
            }
            const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                return typeof value === 'bigint' ? value = value.toString() : value
            })
            __success("All discounted products", JSON.parse(updatedData), res, false);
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

export default new OfferController;