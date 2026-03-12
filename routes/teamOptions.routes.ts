import express from "express";
const router = express.Router();
import TheamOptionsController from "../controllers/theamOptions.controller";
const { create, deleteMany, read, update, updateImage, getSupportEmailTheamOptions } = TheamOptionsController;
import { upload } from "../config/multer.config";

const uploadFields = [
    { name: "site_image", maxCount: 1 }
];

router.post("/create-theam-options", create);
router.post("/update-theam-options", update);
router.post("/update-theam-options-image", upload.fields(uploadFields), updateImage);
router.get("/read-theam-options", read);
router.get("/get-support-email-theam-options", getSupportEmailTheamOptions);
router.post("/delete-theam-options", deleteMany);

export default router;