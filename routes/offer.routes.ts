import express from "express";
const router = express.Router();
import OfferController from "../controllers/offer.controller";
import { optionalVerifyToken } from "../middlewares/optional_auth";
const {
    createOfferProduct,
    updateOffer,
    deleteOffer,
    getOffer,
    getOfferById,
    // getOffers,
    createOfferRank
} = OfferController;

router.post("/create-offer-rank", createOfferRank)
router.post("/create-offer-product", createOfferProduct);
router.post("/update-offer", updateOffer);
router.post("/delete-offer", deleteOffer);
router.put("/get-offer", getOffer);
router.get("/get-offer/:id", getOfferById);

router.post('/update-homepage-offer-products', OfferController.updateHomepageOfferProducts);
router.get('/get-offer-products', OfferController.getAllOfferProducts);

// // client side
// router.put("/offers", getBestSellings);
router.get("/get-home-discounts", OfferController.getDiscounts);
router.put("/get-all-discounted-products", optionalVerifyToken, OfferController.getAllDiscountedProductsById);


export default router;