import express from "express";
const router = express.Router();

import {
  createDiscount,
  deleteDiscount,
  getDiscount,
  getDiscountById,
  getDiscountType,
  updateStatusDiscount,
} from "../controllers/wooDiscount/discount.stepOne";
import {
  createDiscountFilter,
  deleteDiscountFilter,
  getDiscountFilterType,
} from "../controllers/wooDiscount/discount.stepTwo";
import {
  createDiscountRange,
  deleteDiscountRange,
  createDiscountItemQuantity,
} from "../controllers/wooDiscount/discount.stepThree";
import {
  createDiscountRuleLimit,
  implementDiscounts,
} from "../controllers/wooDiscount/discount.stepFour";
import { uploadExcel } from "../config/multer.config";

router.post("/create-discount", createDiscount);
router.put("/get-discount", getDiscount);
router.put("/get-discount-by-id", getDiscountById);
router.get("/discount-types", getDiscountType);
router.post("/discount-delete-force", deleteDiscount);
router.post("/discount-update-enable", updateStatusDiscount);

router.post(
  "/create-discount-filter",
  uploadExcel.single("file"),
  createDiscountFilter
);
router.get("/discount-filter-types", getDiscountFilterType);
router.post("/discount-filter-delete", deleteDiscountFilter);

router.post("/create-discount-range", createDiscountRange);
router.post("/delete-discount-range", deleteDiscountRange);

router.put("/implement-discounts-on-products", implementDiscounts);

router.post("/create-discount-item-quantity", createDiscountItemQuantity);
router.post("/create-discount-ruleLimit", createDiscountRuleLimit);

export default router;
