import express from "express";
const router = express.Router();
import Product from "../controllers/product.controller";

router.get("/products-feed.xml", Product.getProductFeeds2);

export default router;
