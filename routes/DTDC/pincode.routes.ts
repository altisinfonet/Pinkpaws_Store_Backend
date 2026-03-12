import express from "express";
const router = express.Router();
import pincodeController from "../../controllers/DTDC/pincode.controller";
import { uploadExcel } from "../../config/multer.config";


router.put("/dtdc-pincode", pincodeController.aiDTDCPinCodeApiCall);
router.post("/dtdc-tracking", pincodeController.DTDCTracking);
router.put("/pincode", pincodeController.aiDTDCPinCodeApiCall2);

router.post("/add-biker-delivery-pincode", uploadExcel.single("file"), pincodeController.deliveryPincodes);
router.get("/get-all-pincodes", pincodeController.getAllPincodes)
router.post("/update-pincode", pincodeController.updatePincode);
router.post("/delete-multiple-pincodes", pincodeController.deletePincodes);


//client
router.get("/get-client-order-dtdc-track/:id", pincodeController.getOrderByIdDTDCTRACK);

router.get("/get-awb-numbers/:id", pincodeController.getOrderByIdDTDC);
router.post("/get-dtdc-tracking", pincodeController.getProductByIdDTDCTRACK);


export default router;