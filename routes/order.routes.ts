import express from "express";
const router = express.Router();
import OrderController from "../controllers/order.controller";
import { verifyToken } from "../middlewares/auth";
import { verifyAdminToken } from "../middlewares/admin_auth";

// router.post("/create-status", OrderController.createStatus);
// router.post("/create-order", verifyToken, OrderController.createOrder);
router.post("/order", verifyToken, OrderController.Order);
router.post("/create-order-op", verifyToken, OrderController.createOrderOp);
router.post("/update-order/:id", verifyAdminToken, OrderController.updateOrder);
router.post("/update-order-delivery", verifyAdminToken, OrderController.updateOrderDelivery);

router.post("/customer-update-order/:id", verifyToken, OrderController.customerUpdateOrder);
router.put("/get-order-list", OrderController.getOrderList);
router.get("/get-order-status-list", OrderController.getOrderStatusList);
router.post("/update-wallet-transaction", OrderController.updateWalletTransaction);

router.get("/get-order-list/:id", OrderController.getOrderById);
router.get("/get-client-order-list/:id", OrderController.getOrderById);

// order cancellation reason
router.get("/get-all-order-cancellation-reasons", OrderController.allOrderCancellationReasons);
router.post("/modify-order-cancellation-reason", OrderController.orderCancellationReason);


router.post("/add-batch-number/:orderId", OrderController.addBatch);
router.post("/add-site-code", OrderController.addSiteCode);

router.post("/generate-adhoc-invoicev2", OrderController.adhocInvoice);
router.post("/add-gst-state-code", OrderController.addGSTCode);
router.get("/get-current-invoice-number", OrderController.getCurrenctInvoice)
router.put("/update-current-invoice-number", OrderController.updateCurrenctInvoice)
// router.post("/generate-adhoc-invoice", verifyAdminToken, OrderController.adhocInvoicev4);

// Main API
router.post("/generate-adhoc-invoice", verifyAdminToken, OrderController.adhocInvoicev3);

// router.post("/generate-storewise-adhoc-invoice", verifyAdminToken, OrderController.adhocStorewiseInvoice);


router.get("/get-awb-service-type", OrderController.getAwbServiceType);
router.post("/get-awb-number", verifyAdminToken, OrderController.getAwbNumbers);
router.post("/biker-delivery-info", OrderController.deliveryInfo);


router.get("/get-order-state", OrderController.getOrderState);
router.post("/order/batch", OrderController.orderBatch);

router.post("/update-multiple-order-status", OrderController.updateMultipleOrderStatus);
router.post("/delete-multiple-order-force", OrderController.deleteMultipleOrderForce);
router.post("/delete-multiple-order", OrderController.deleteMultipleOrder);

router.get("/get-order-date", OrderController.getOrderDate);
// router.get('/get-order-registered-user-filter-list', OrderController.getOrderRegisteredUserFilterList);

// order shipping and billing address
router.post("/order/update/:key", OrderController.updateOrderAddress);

// send order email data
router.post("/order/email/send", OrderController.sendOrderEmail);
router.post("/order/get-pdf", OrderController.getPdf);
router.get("/order/download-invoice/:id", OrderController.downloadPdf);

// order note
router.post("/orders/:id/notes", OrderController.createOrderNote);
router.get("/order/notes/:id", OrderController.getOrderNotesById);
router.post("/orders/:id/notes/:note_id", OrderController.deleteOrderNote);

// wallet
// router.post("/order-wallet-amount-toggle", OrderController.orderWalletAmountToggle);


// rozorpay
// router.post("/create/order-id", verifyToken, OrderController.createOrderId);
router.post("/payment", verifyToken, OrderController.rozorPayment);

// client side
router.post("/order-return", verifyToken, OrderController.customerOrderReturn);

export default router;


// razorpay_order_id:"order_O2pkbbZLePgwGI"
// razorpay_payment_id:"pay_O2pkzfgHGy11bB"
// razorpay_signature:"6faa75b2551395b165dbd1e321b8b645c3c2fc690d8e0ed3d88ddc0126b79845"

// succeeded
// failed
// cancelled
// timeout

// 1 pending
// 2 processing
// 3 on hold
// 4 completed
// 5 cancelled
// 6 refunded
// 7 failded
// 8 draft