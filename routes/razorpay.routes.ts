import express from "express";
import razorpayController from "../controllers/razorpay.controller";
const router = express.Router();
const { razorpayWebhook } = razorpayController;

router.post("/razorpay-webhook", razorpayWebhook);

export default router;