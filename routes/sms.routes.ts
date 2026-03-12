import express from "express";
import smsController from "../controllers/sms.controller";
const router = express.Router();

router.post("/send-sms-otp", smsController.sendSmsOtp);

export default router;