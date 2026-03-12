import express from "express";
const router = express.Router();
import giftCardController from "../controllers/gift_cart.controller";
import { verifyAdminToken } from "../middlewares/admin_auth";
import { verifyToken } from "../middlewares/auth";


router.route("/gift-card")
    .post(verifyAdminToken, giftCardController.createGiftCard)
    .put(verifyAdminToken, giftCardController.getGiftCards);

router.route("/gift-card/:id")
    .get(verifyAdminToken, giftCardController.getOneGiftCard)
    .patch(verifyAdminToken, giftCardController.updateGiftCard)
    .delete(verifyAdminToken, giftCardController.deleteGiftCard);

router.post(
    "/gift-card/redeem/:code", verifyToken, giftCardController.redeemGiftCard);

router.post(
    "/gift-card/send", verifyAdminToken, giftCardController.sendGiftCard);

router.get("/gift-card-balance", verifyToken, giftCardController.getGiftCardWalletBalance);
router.put("/gift-card/transaction-details", verifyToken, giftCardController.giftCardWalletTransactionDetails);
router.put("/gift-card/all-transaction-details", giftCardController.giftCardWalletAllTransactionDetails);


export default router;