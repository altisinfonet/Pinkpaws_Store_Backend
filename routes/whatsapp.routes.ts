import express from "express";
const router = express.Router();
import whatsappController from "../controllers/whatsapp.controller";

// router.put("/get-campaign", whatsappController.getTemplatesController);
router.post("/send-wp-confirm-order", whatsappController.sendWpConfirmOrderController);
router.post("/send-invoice/:id", whatsappController.sendInvoice);

router.post("/send-wp-cancel-order", whatsappController.sendWpCancelOrderController);

router.post("/send-wp-order-update", whatsappController.sendWpOrderUpdateController);
router.put("/send-wp-abandoned-cart", whatsappController.sendWpAbandonedCartController);
router.post("/send-otp-wp", whatsappController.sendOTPWpController);
router.post("/send-notify-wp", whatsappController.sendNotifyWpController);
router.post("/send-giftcard-wp", whatsappController.sendGiftcardController);


export default router;