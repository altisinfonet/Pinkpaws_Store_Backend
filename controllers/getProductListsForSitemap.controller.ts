
import { Request, Response } from "express";
import { __error, __success } from "../_helpers/response.helper";
import getProductListsForSitemapService from "../services/getProductListsForSitemap.service";

class ProductCategoryListController {


    async allProducts(req: Request, res: Response) {
        try {
            const getAllProducts: any = await getProductListsForSitemapService.getAllProducts();

            if (getAllProducts?.success) {
                const updatedData = JSON.stringify(getAllProducts?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City", JSON.parse(updatedData), res, false);
            } else {
                __error(getAllProducts?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };

    async allCategory(req: Request, res: Response) {
        try {
            const getAllCategories: any = await getProductListsForSitemapService.getAllCategories();

            if (getAllCategories?.success) {
                const updatedData = JSON.stringify(getAllCategories?.data, (_key, value) => {
                    return typeof value === 'bigint' ? value = value.toString() : value
                })
                __success("Location And City", JSON.parse(updatedData), res, false);
            } else {
                __error(getAllCategories?.error, res);
            }
        } catch (error: any) {
            __error(error?.message, res);
        }
    };
}

export default new ProductCategoryListController;
