import express from "express";
const router = express.Router();
import Product from "../controllers/product.controller";
import { upload, uploadExcel } from "../config/multer.config";
import { optionalVerifyToken } from "../middlewares/optional_auth";
import { verifyAdminToken } from "../middlewares/admin_auth";
import { checkSize } from "../_helpers/common.helper";

const uploadFields = [
    { name: "product_image", maxCount: 1 },
    { name: "product_gallery_image" },
    { name: "downloadable_files" },
];

// ########## product #############
router.post("/create-product", verifyAdminToken, Product.createProduct); // create
router.post("/update-product-image", verifyAdminToken, upload.fields(uploadFields), checkSize, Product.updateProductImage); //product image update
router.put("/get-product", verifyAdminToken, Product.getProduct); // read
// router.put("/get-product", Product.getProduct); // read
router.get("/get-product/:id", verifyAdminToken, Product.getProductById); // read by product id
router.get("/get-product-variation/:id", Product.getProductVariationById); // read by product id
router.post("/get-product-stock-by-branch", verifyAdminToken, Product.getProductStocknByBranch); // read by product id
router.post("/update-product-stock-by-branch", uploadExcel.single("file"), Product.updateProductStocknByBranch2); // read by product id
router.post("/update-product-stock-status", Product.updateProductStockStatus);
router.put("/track-inventory", verifyAdminToken, Product.trackInventory)
router.put('/update-product-status-manually', Product.updateProductStatusManually); // update product status
router.put("/track-noname-product", Product.trackInventory2)

router.post('/update-product', verifyAdminToken, Product.updateProduct); // update
router.post('/update-product-hsn', verifyAdminToken, Product.updateHsnByID); // update hsn by id
router.post("/upload-downloadable-file", upload.fields(uploadFields), Product.uploadDownloadableFile); //product downloadable file update
router.post('/update-product-status', verifyAdminToken, Product.updateProductStatus); // update product status
router.post("/delete-product", verifyAdminToken, Product.deleteProduct); //delete
router.post("/delete-multiple-product", verifyAdminToken, Product.deleteMultipleProduct);
router.post("/product/batch", Product.productBatch);
router.post('/update-variation-rank', verifyAdminToken, Product.updateVariationRank); // update

router.post('/update-product-stock', Product.updateProductStock);

router.get("/get-product-type", Product.getProductType);
router.get("/get-product-stock-type", Product.getProductStockType);
router.get("/admin-get-product-slug/:title", Product.getSlug);

// ######### product category #############
router.post("/create-product-category", Product.createProductCategory); //create
router.post("/update-product-category-image", upload.single('category_image'), checkSize, Product.updateProductCategoryImage); //product category image update
router.put("/get-product-category", Product.getProductCatgory); // read
router.get("/get-product-category/:id", Product.getProductCategoryById); //read by id
router.post('/update-product-category', Product.updateProductCategory); // update
router.post('/update-product-category-rank', Product.updateProductCategoryRank); // update

router.post("/delete-product-category", Product.deleteProductCategory); //delete
router.post("/delete-multiple-product-category", Product.deleteMultipleProductCategory);
router.post("/reset-product-rank", Product.resetProductRank);

// ######### product tag #################
router.post("/create-product-tag", Product.createProductTag); // create
router.put("/get-product-tag", Product.getProductTag); // read
router.get("/get-product-tag/:id", Product.getProductTagById); // read by id
router.post('/update-product-tag', Product.updateProductTag); // update
router.post("/delete-product-tag", Product.deleteProductTag); //delete
router.post("/delete-multiple-product-tag", Product.deleteMultipleProductTag);

// ######## product attribute ################
router.post("/create-product-attribute", Product.createProductAttribute); //create
router.put("/get-product-attribute", Product.getProductAttribute); //read
router.get("/get-product-attribute/:id", Product.getProductAttributeById); // read by id
router.post('/update-product-attribute', Product.updateProductAttribute); // update
router.post("/delete-product-attribute", Product.deleteProductAttribute); //delete
router.post("/update-product-attribute-term-rank", Product.updateTermRank)

// ########### product attribute term ##################
router.post("/create-product-attribute-term", Product.createProductAttributeTerm); //create
router.post('/update-product-attribute-term', Product.updateProductAttributeTerm); // update
router.post("/delete-product-attribute-term", Product.deleteProductAttributeTerm); //delete
router.post("/update-product-attribute-term-image", upload.single('term_image'), checkSize, Product.updateProductAttributeTermImage); //product attribute term image update
router.put("/get-products-by-attribute/:id", Product.getProductsByAttributeId);

// client side
router.get("/front-get-product/:slug", Product.getProductBySlug); // read by product id
router.put("/front-get-related-product", Product.getRelatedData); // read by product id
router.put("/get-related-products", Product.getRelatedProduct);
router.put("/product-list", optionalVerifyToken, Product.getSearchedProductList);
router.put("/get-products-by-category/:slug", optionalVerifyToken, Product.getProductsByCategory); // get product by category slug
router.put("/get-products-by-attribute-term/:slug", optionalVerifyToken, Product.getProductsByAttribute); // get product by attribute term slug

router.get("/search", Product.searchProducts);

router.get("/popular-search-list", Product.getPopularSearchList);
router.put("/relevant-search", Product.getRelevantSearchList);
router.post("/get-product-stock", Product.getProductStock)

router.all("/products/manage", Product.productManage); // product manage [ genesys ]
// router.post('/product/articles', Product.productArticles); // product articles [ genesys ]
// router.post('/product/inventory/group', Product.productInventoryGroup); // product inventory group [ genesys ]

// product offer list
router.put("/get-product-offer-list", Product.getProductOfferList);

// product brand list
router.post("/get-product-brand-list", Product.getProductBrandList);

// for Meta Data
router.get("/create-product-meta-data", Product.createProductMetaData);
router.get("/get-product-meta/:slug?", Product.getProductMetaBySlug);
// {{BASE_URL}}/product-list?category=1&category=2&attribute=1&min_price=20&max_price=40&variation=1

router.get("/download-products-feed.xml", Product.getProductFeeds); //read by id

router.post("/update-image-rank", Product.imageRank)

//subcategory brand ranking 
router.post("/create-subcategory-brand", Product.createSubcategoryBrand)
router.get("/subcategory/:categoryId/brands-with-products", Product.getBrandsWithProducts)
router.post("/delete-subcategory-brand", Product.DeleteSubcategoryBrand)
router.post("/update-subcategory-brand", Product.updateSubcategoryBrand)
router.post('/brand-rankings', Product.getBrandRanking)




router.post('/upload-hsn-codes', uploadExcel.single("file"), Product.uploadHsnCodes)


export default router;