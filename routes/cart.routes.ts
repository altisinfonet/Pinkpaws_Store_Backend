import express from "express";
const router = express.Router();
import CartController from "../controllers/cart.controller";
import { verifyToken } from "../middlewares/auth";
const { createCart, updateCart, getCart, getCartItem, getCartItemOp, deleteCartById, totalCartItem, cartHoldingManage, cartHoldingDetails, updateCartHolidingManage } = CartController;

router.post("/create-cart", verifyToken, createCart);
router.post("/update-cart", verifyToken, updateCart);
router.get("/get-cart-items", verifyToken, getCartItem);
router.get("/get-cart-items-op", verifyToken, getCartItemOp);
router.put("/cart", verifyToken, getCart);
// router.get("/delete-cart/:id", verifyToken, deleteCartById);
router.get("/cart-item-count", verifyToken, totalCartItem);

router.post("/cart-holding", verifyToken, cartHoldingManage);
router.get("/cart-holding-details", verifyToken, cartHoldingDetails);
router.post("/update-cart-holding", verifyToken, updateCartHolidingManage);

export default router;