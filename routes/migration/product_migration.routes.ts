import express from "express";
const router = express.Router();
import Product from "../../controllers/migration/product_migration.controller";


// Product and Product Variation Migration
// router.get("/product-migration-with-log/", Product.productMigationWithLog); // s

router.get("/product-migration/:variation?", Product.migrationProduct); // *
router.get("/product-category-migration", Product.migrationProductCategory); // *
router.get("/product-attribute-migration", Product.migrationProductAttribute); // *
router.get("/product-attribute-term-migration", Product.migrationProductAttributeTerm); // *
router.get("/product-tag-migration", Product.migrationProductTag); // *


router.get("/product-category-relation-migration", Product.migrationProductCateogryUpdate); // *
router.get("/product-attribute-relation-migration", Product.migrationProductAttributeUpdate); // *
router.get("/product-tag-relation-migration", Product.migrationProductTagUpdate); // *


// router.post("/product-category-relation-migration-with-pinkId", Product.migrationSingleProductCateogryUpdate); // s
// router.get("/product-category-pinkid-relation-migration", Product.migrationProductCateogryWithPinkIdUpdate); // s

// product category id product category parent id relation
router.get("/product-category-id-and-parent-relation", Product.migrationProductCategoryIdAndParentRelation); // *

// ########## product and product variation image migration ################
router.get("/product-image-migration", Product.migrationProductImageUpdate); // *
router.get("/product-variation-image-migration", Product.migrationProductVariationImageUpdate); // *

// router.get("/product-image-migration-relations", Product.productToImageRelations); // s


// New Arrival Migrations
router.post("/newarrival-migration-relations", Product.migrationNewArrivelProductRelations); //  ===>>> x
// Best Seller Migrations
router.post("/bestseller-migration-relations", Product.migrationBestSellerProductRelations); // ===>>> x

// product attribute term relation
router.get("/product-attribute-term-relation-migration", Product.migrationProductAttributeTermRelation); // *

// product category image 
router.get("/product-category-image", Product.migrationProductCategoryImage); // *

// product variation attribute
router.get("/product-variation-attribute-migration", Product.migrationProductVariationAttribute); // *

// product variation term attribute
router.get("/product-variation-term-attribute-migration", Product.migrationProductVariationAttributeTerm); // * 


// product attribute term image migration
router.get("/product-attribute-term-image-migration", Product.productAttributeTermImageMigration); // *

router.post("/file-transfer", Product.fileTransfer);


// product category display show home enable migration
router.post("/product-category-show-home-page", Product.productCategoryShowHomePage);

// product offer migration
router.post("/product-offer-migration", Product.productOfferMigrationPage);

// product review
router.get("/product-reviews", Product.migrationProductReviews); // *


// genesys temporary..........
// product category marge and get only group_code_genesys null data
router.get("/nongenesys-product-category", Product.nongenesysProductCategory);
router.get("/genesys-product-category", Product.genesysProductCategory);
router.get("/product-icode-migration", Product.productIcodeMigration);

// product stock update from ganesys
router.get("/product-stock-ganesys-migration", Product.productStockGanesys);
router.get("/product-article-migration", Product.productArticle);
router.get("/product-inventory-group-migration", Product.productInventoryGroup);
router.get("/product-ganesys-item-migration", Product.productGanesysItemGroup);
router.get("/count-itemcode", Product.productItemCodeCountGinesys);
router.get("/count-total-product", Product.totalProductCount);

export default router;