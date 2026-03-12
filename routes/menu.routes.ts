import express from "express";
const router = express.Router();
import MenuController from "../controllers/menu.controller";
import { upload } from "../config/multer.config";

router.post("/create-menu-item", MenuController.menuItemSave);
router.post("/create-menu-type", MenuController.createMenuTypes);
router.post("/custom-menu-create", MenuController.customMenuCreate);
router.put("/get-custom-menu-item", MenuController.getCustomMenuItem)
router.post("/update-custom-menu", MenuController.updateCustomMenu);
router.post("/update-custom-menu-image", upload.single('custom_menu_image'), MenuController.updateCustomMenuImage);
router.put("/get-menu-types", MenuController.menuTypeGetWithItems);
router.put("/update-menu-types-display-rank", MenuController.updateMenuTypesDisplayRank);

router.get("/get-all-menu-types", MenuController.getAllMenuType);
router.post("/delete-menu-item", MenuController.deleteMenuItem);
router.post("/remove-menu-item", MenuController.removeMenuItem)
router.post("/delete-menu-type", MenuController.deleteMenuType)

export default router;