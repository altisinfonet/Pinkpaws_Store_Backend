import { service_error, service_success } from "../_helpers/response.helper";
import prisma from "../util/prisma_client";

class GetProductListsForSitemapService {
    async getAllProducts() {
        try {
            const products = await prisma.product.findMany({
                where: {
                    status_id: 1,
                },
                select: {
                    slug: true,
                    id: true
                },
            });
            return service_success(products);
        } catch (error: any) {
            return service_error(error);
        }
    };

    async getAllCategories() {
        try {
            const categories = await prisma.productCategory.findMany({
                // where: {
                //     status_id: 1,
                // },
                select: {
                    slug: true,
                    id: true
                },
            });
            return service_success(categories);
        } catch (error) {
            return service_error(error);
        }
    };
}

export default new GetProductListsForSitemapService;