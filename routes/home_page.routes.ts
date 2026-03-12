import express from "express";
const router = express.Router();
import HomePage from "../controllers/home_page.controller";
import { upload } from "../config/multer.config";

const uploadFields = [
    { name: "large_image_device", maxCount: 1 },
    { name: "medium_image_device", maxCount: 1 },
    { name: "small_image_device", maxCount: 1 },
];

// ############# home Page ##############
router.post("/create-home-page", HomePage.createHomePage);
router.post("/update-home-page", HomePage.updateHomePage);
router.get("/get-home-page", HomePage.getHomePage); //
// router.post("/update-seller-banner", file_upload.fields(uploadFields), HomePage.updateSellerBanner); //seller image banner update


// ########### home banner #############
router.post("/create-home-banner", HomePage.createHomeBanner);
router.post("/update-home-banner", HomePage.updateHomeBanner)
router.post("/update-home-banner-image", upload.fields(uploadFields), HomePage.updateHomeBannerImage); //home image banner update
router.put("/home-banner-list", HomePage.getHomeBannerList);
router.get("/home-banner-list/:id", HomePage.getHomeBannserListById);
router.post("/delete-multiple-home-banner", HomePage.deleteMultipleHomeBanner);

// ########### best seller banner #############
router.post("/create-seller-banner", HomePage.createSellerBanner);
router.post("/update-seller-banner", HomePage.updateSellerBanner)
router.post("/update-seller-banner-image", upload.fields(uploadFields), HomePage.updateSellerBannerImage); //home image banner update
router.put("/home-seller-list", HomePage.getSellerBannerList);
router.get("/home-seller-list/:id", HomePage.getSellerBannserListById);
router.post("/delete-multiple-seller-banner", HomePage.deleteMultipleSellerBanner);

// client side
router.get("/home-page", HomePage.homePage);
router.get("/home-page-banner", HomePage.homePageBanner);
router.get("/home-page-bestSeller", HomePage.homePageBestSellerBanner);
router.get("/home-page-category-data", HomePage.homePageCategiryData);
router.get("/home-page-catalogs", HomePage.homePageCatalogs);


export default router;