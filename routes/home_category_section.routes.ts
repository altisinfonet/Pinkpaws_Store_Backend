import express from "express";
const router = express.Router();
import HomeCategoryController from "../controllers/home_category_section.controller";


// admin
router.post('/update-homepage-category-rank', HomeCategoryController.updateHomepageCategoryRank);
router.get('/get-homepage-category', HomeCategoryController.getHomepageCategory);

router.post('/update-homepage-cat-category-rank', HomeCategoryController.updateHomepageCatCategoryRank);
router.get('/get-homepage-cat-category', HomeCategoryController.getHomepageCatCategory);
//client
router.get("/home-page-cat-category", HomeCategoryController.homePageCatCategory);

export default router;