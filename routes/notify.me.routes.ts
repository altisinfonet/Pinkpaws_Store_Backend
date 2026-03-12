import express from "express";
const router = express.Router();
import NotifyMeService from "../controllers/notify.me.controller";
import { verifyToken } from "../middlewares/auth";
import { optionalVerifyToken } from "../middlewares/optional_auth";
const { createNotifyMe, deleteNotifyMe, checkStockNotify, getNotify, sendNotifyMeNotification } = NotifyMeService;

router.post("/create-notify-me", optionalVerifyToken, createNotifyMe);
router.post("/delete-notify-me", deleteNotifyMe);
router.post("/check-stock-notify", checkStockNotify);

router.put("/get-notify-requests", getNotify);


router.put("/send-notifyme-notification", sendNotifyMeNotification);



export default router;