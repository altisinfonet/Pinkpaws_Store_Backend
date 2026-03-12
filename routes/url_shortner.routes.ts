import express from "express";
import urlShortnerController from "../controllers/url_shortner.controller";
const router = express.Router();

router.post("/short-url", urlShortnerController.getShortUrl);
// router.post("/send-invoice/:id", urlShortnerController.sendInvoice);



export default router;