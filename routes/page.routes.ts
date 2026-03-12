import express from "express";
const router = express.Router();
import PageController from "../controllers/page.controller";
import { verifyAdminToken } from "../middlewares/admin_auth";
import { upload } from "../config/multer.config";

// router.post("/create-status", OrderController.createStatus);
router.put("/get-page-list", PageController.getPagesList);
router.get("/get-page/:slug", PageController.getPageBySlug);
router.get("/admin-get-page/:slug", PageController.adminGetPageBySlug);
router.get("/admin-get-page-slug/:title", PageController.getSlug);
router.post("/update-page-image", upload.single('page_image'), PageController.updatePageImage);
router.get("/get-page-template", PageController.getTemplates);
router.delete("/delete-page/:id", verifyAdminToken, PageController.deletePageBySlug);
router.get("/get-page-meta/:slug?", PageController.getPageMetaBySlug);
router.post("/home-page-meta-update", PageController.updatePageMeta);

export default router;