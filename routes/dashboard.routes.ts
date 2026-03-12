import express from "express";
const router = express.Router();
import DashboardController from "../controllers/dashboard.controller";
import { verifyAdminToken } from "../middlewares/admin_auth";

router.put("/dashboard-item-count", verifyAdminToken, DashboardController.dashboardItemCount);
router.put("/dashboard-order-list", verifyAdminToken, DashboardController.dashboardOrderList);
router.put("/dashboard-user-list", verifyAdminToken, DashboardController.dashboardUserList);
// router.get("/get-product-search/:id", DashboardController.getProductSearchDataById);
// router.get("/category-search", DashboardController.categorySearch);

router.put("/dashboard/orders", verifyAdminToken, DashboardController.dashboardOrders);
router.put("/dashboard/order-device", verifyAdminToken, DashboardController.dashboardOrderDevices);
router.put("/dashboard/earnings", verifyAdminToken, DashboardController.dashboardEarnings);
router.put("/dashboard/items", verifyAdminToken, DashboardController.dashboardItems);
router.put("/dashboard/earning-report", verifyAdminToken, DashboardController.dashboardEarningReports);
router.put("/dashboard/top-items", verifyAdminToken, DashboardController.dashboardTopItems);
router.put("/dashboard/top-brands", verifyAdminToken, DashboardController.dashboardTopBrands);
router.put("/dashboard/top-categories", verifyAdminToken, DashboardController.dashboardTopCategories);


export default router;