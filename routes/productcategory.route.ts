import express from "express";
const router = express.Router();
import ProductCategoryListController from "../controllers/getProductListsForSitemap.controller";

router.get('/get-all-products-for-site-map', ProductCategoryListController.allProducts);
router.get('/get-all-catgory-for-site-map', ProductCategoryListController.allCategory);

export default router