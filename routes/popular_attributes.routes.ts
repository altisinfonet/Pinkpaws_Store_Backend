import express from "express";
const router = express.Router();
import BrandsController from "../controllers/popular_brands.controller";

router.post('/update-homepage-popular-brands', BrandsController.updateHomepagePopularBrands);
router.get('/get-popular-brands', BrandsController.getPopularBrands);

// client side
router.get("/popular-brands", BrandsController.popularBrands);

export default router;