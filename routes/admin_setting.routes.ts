import express from "express";
const router = express.Router();
import AdminSettingService from "../controllers/admin.setting.controller";
import verifyApiSecretMiddleware from "../middlewares/apiKay_auth";
const { createAdminSetting, deleteAdminSetting, getAdminSettingById, updateAdminSetting, getAppVersion, appVersion, revokApiKeys, adminHeartbeat } = AdminSettingService;

router.post("/create-admin-setting", createAdminSetting);
router.post("/update-admin-setting", updateAdminSetting);
router.post("/delete-admin-setting", deleteAdminSetting);
router.get("/get-admin-setting/:setting_id", getAdminSettingById);
router.get("/revokApiKeys", revokApiKeys);

router.post("/add-update-app-version", appVersion);
router.get("/get-app-version", getAppVersion);

router.get("/test-middleware", verifyApiSecretMiddleware, (req, res) => {
    console.log("verifyApiSecretMiddleware Success");
    res.send("verifyApiSecretMiddleware Success")
})

router.get("/admin/heartbeat", adminHeartbeat);


export default router;