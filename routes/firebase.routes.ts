import express from "express";
const router = express.Router();
import firebasaeController from "../controllers/firebase.controller";
import { verifyToken } from "../middlewares/auth";
import { upload } from "../config/multer.config";
import json_file_upload from "../config/jsonUpload.config";


router.post("/upload-firebase-json", json_file_upload.single('upload_json'), firebasaeController.uploadJSON)

router.put("/new-user", firebasaeController.newUser);
router.post("/add-fcm-token", verifyToken, firebasaeController.addFCMToken);
router.post("/send-notification-to-all-users", upload.single('image_file'), firebasaeController.sendNotificationToAllUsers);
router.put("/notification-list", firebasaeController.notificationList);
router.post("/resent-view-notification", verifyToken, firebasaeController.resentViewNotification);
router.post("/order-confirmation-notification", verifyToken, firebasaeController.orderConfirmationNotification);
router.post("/send-notification", firebasaeController.notification);

// router.get("/user-who-recently-viewed-products", firebasaeController.getUser);

// notification preferences
router.get("/notification-preferences", verifyToken, firebasaeController.fetchNotificationPreferences);
router.post("/update-notification-preferences", verifyToken, firebasaeController.updateNotificationPreferences);



export default router;