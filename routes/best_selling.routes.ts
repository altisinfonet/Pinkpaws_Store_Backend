import express from "express";
const router = express.Router();
import BestSellingController from "../controllers/best_selling.controller";
import { optionalVerifyToken } from "../middlewares/optional_auth";
// const { createBestSellingProduct, updateBestSelling, deleteBestSelling, getBestSelling, getBestSellingById, getBestSellings, createBestSellingRank } = BestSellingController;

// router.post("/create-best-selling-rank", createBestSellingRank)
// router.post("/create-best-selling-product", createBestSellingProduct);
// router.post("/update-best-selling", updateBestSelling);
// router.post("/delete-best-selling", deleteBestSelling);
// router.put("/get-best-selling", getBestSelling);
// router.get("/get-best-selling/:id", getBestSellingById);

router.post('/update-homepage-best-sellings', BestSellingController.updateHomepageBestSellings);
router.get('/get-best-sellings', BestSellingController.getAllBestSellings);

// client side
router.put("/best-sellings", optionalVerifyToken, BestSellingController.getBestSellings);

export default router;