import express from "express";
const router = express.Router();
import GSTController from "../controllers/gst.controller";
import { updateStatusDiscount } from "../controllers/wooDiscount/discount.stepOne";
import gst from "../controllers/gst.controller";

router.post("/create-gst", gst.createGst);
router.put("/get-gst", gst.getGst);
router.get("/get-gst/:id", gst.getGstById);
router.post("/delete-gst", gst.deleteGstById);
router.post("/update-gst", gst.updateGst);
router.post("/gst-update-enable", updateStatusDiscount);
router.get("/hsn-search", gst.hsnSearch);


router.put("/get-gst-details", gst.getGstDetails);

export default router;