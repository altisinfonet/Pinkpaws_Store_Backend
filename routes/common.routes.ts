import express from "express";
const router = express.Router();
import common from "../controllers/common.controller";

// ########### total items ###################
router.get("/total-items/:name/:search?/:type_id?/:stock_id?/:status_id?/:category_id?", common.getTotalItems);

// ########### search ###########

// product search 
router.get("/product-search", common.productSearch);
router.get("/search-products-by-icode", common.searchProducts);
router.get("/variation-product-search", common.variationProductSearch);
router.get("/get-product-search/:id", common.getProductSearchDataById);

router.get("/category-search", common.categorySearch);
router.get("/cat-category-search", common.catCategorySearch);
router.get("/attribute-search", common.attributeSearch);
// router.get("/tag-search", common.tagSearch);
router.get("/sku-search", common.skuSearch);
router.get("/sitemap-items", common.siteMapItems);

export default router;