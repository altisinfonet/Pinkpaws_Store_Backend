import express from "express";
const router = express.Router();
import FeatureSectionController from "../controllers/feature_seation.controller";
import { optionalVerifyToken } from "../middlewares/optional_auth";
const {
    createFeatureSeactionProduct,
    updateFeatureSeaction,
    deleteFeatureSeaction,
    getFeatureSeaction,
    getFeatureSeactionById,
    // getFeatureSeactions,
    createFeatureSeactionRank
} = FeatureSectionController;

router.post("/create-feature-section-rank", createFeatureSeactionRank)
router.post("/create-feature-section-product", createFeatureSeactionProduct);
router.post("/update-feature-section", updateFeatureSeaction);
router.post("/delete-feature-section", deleteFeatureSeaction);
router.put("/get-feature-section", getFeatureSeaction);
router.get("/get-feature-section/:id", getFeatureSeactionById);

router.post('/update-homepage-feature-products', FeatureSectionController.updateHomepageFeatureProducts);
router.get('/get-feature-products', FeatureSectionController.getFeatureProducts);

// // client side
// router.put("/getFeatureSeactions", getBestSellings);
router.put('/featured-products', optionalVerifyToken, FeatureSectionController.featureProducts);


export default router;