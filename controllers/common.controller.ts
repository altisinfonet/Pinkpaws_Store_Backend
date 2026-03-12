import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import CommonService from "../services/common.service";
import { serviceResponse } from "../type/common.type";

class CommonController {
    constructor() { }


    async getTotalItems(req: Request, res: Response) {
        try {
            console.log(req?.params)
            const itemName = req.params.name;
            let serviceRes: any;

            serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);

            // if (itemName === 'products') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'categories') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'attributes') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'product_tag') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'coupon') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'storeLocator') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'testimonial') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            // if (itemName === 'user') {
            //     serviceRes = await CommonService.getTotalItemsService({ itemName }, req?.params);
            // }

            __success(`total ${itemName}`, serviceRes?.data, res, false);
        } catch (error: any) {
            __error("something went to wrong", res);
        }
    }

    async productSearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;
            const serviceRes: serviceResponse = await CommonService.productSearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product Searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async searchProducts(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;
            const serviceRes: serviceResponse = await CommonService.searchProductsService({ ...req?.body, search: searchKey });
            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product Searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async variationProductSearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;
            const serviceRes: serviceResponse = await CommonService.variationProductSearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Variation Product Searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };



    async getProductSearchDataById(req: Request, res: Response) {
        try {
            const productId = req?.params?.id;
            const serviceRes: serviceResponse = await CommonService.getProductSearchDataService({ product_id: +(productId) });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product Searched Data", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async categorySearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;

            const serviceRes: serviceResponse = await CommonService.categorySearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Category searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async catCategorySearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;

            const serviceRes: serviceResponse = await CommonService.catCategorySearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Category searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async attributeSearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;

            const serviceRes: serviceResponse = await CommonService.attributeSearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Attribute searched Results", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async skuSearch(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;

            const serviceRes: serviceResponse = await CommonService.skuSearchService({ ...req?.body, search: searchKey });
            // serviceRes.data['id'] = serviceRes.data['id'].toString();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Product Created Successfully", JSON.parse(updatedData), res, false);
            } else {
                __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async siteMapItems(req: Request, res: Response) {
        try {
            const searchKey = req?.query?.search;

            const serviceRes: serviceResponse = await CommonService.siteMapItemsService();

            if (serviceRes?.success) {
                const updatedData = JSON.stringify(serviceRes?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Sitemap Created Successfully", JSON.parse(updatedData), res, false);
            } else {
                return __error(serviceRes?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };
}

export default new CommonController;