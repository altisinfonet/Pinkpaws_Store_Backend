import express from "express";
const router = express.Router();
import UserController from "../controllers/user.controller";
import { verifyToken } from "../middlewares/auth";
import { verifyToken as verifyToken2 } from "../middlewares/auth_v2";
const {
    createUser,
    userDataMigration,
    updateUser,
    deactivateUser,
    verifyDeactivationOTP,
    getUser,
    getUserById,
    setToken, sendOtp,
    sendOtpSMS, verifyOTP,
    singInv1, singInv2,
    singUpv1, singUpv2,
    userFind, setNewToken,
    changePassword,
    userLogout,
    userLogoutAll,
    setToken2,
    singInv12, singInv22,
    singUpv12, singUpv22,
    getUserShippingAddresses,
    getWishListIds, getUserAddress,
    addUserShippingAddresse,
    updateUserShippingAddresse,
    deleteUserShippingAddresse,
    addUserBillingAddresse,
    updateUserBillingAddresse,
    deleteUserBillingAddresse,
    getUserBillingAddresses,
    userDetails, getUserByCredential,
    setResetToken, userDetails2,
    resetPassword, getStatus,
    getUserDropDown, getRoles,
    userOrderList,
    getWishList,
    createWishList,
    deleteWishList,
    createUserReview,
    getAppReview,
    createAppReview,
    updateUserReview,
    deleteUserReview,
    getUserReview,
    getUserReviewById,
    updateUserReviewImage,
    changeAccountDetails,
    updateProfilePicture,
    createWalletTransaction,
    getTotalWalletAmount,
    walletTransactionDetails,
    giftWalletAmount,
    allWalletTransactionDetails,
    getProductReviews,
    getTemplates, updateAddress,
    deleteMultipleReviews,
    deleteUser, getAllUserReview,
    updateReview, getdeletedUsers,
    deleteInactiveUsers,
    updateReviewPermission,
    getUserReviewPermission,
    updateMultipleReviewsStatus,
    singInAdminv1, getAdminLogs,
    getSearchHistory, getUserByCredentials,
    setTokenForAdmin, getUsersCredentials,
    quickVerifyPhOrEmail,
    singInAdminv12,
    setTokenForAdmin2,
    deleteCookies,
    sendRequest,
    getRequest, userToken,
    updateRequest,
    updateUserDetails,
    getArchiveWalletTransaction,
    getArchiveData,
    createWalletOrderId
} = UserController;
// import file_upload from "../config/multer.config";
import { verifyAdminToken } from "../middlewares/admin_auth";
import { verifyAdminToken as verifyAdminToken2 } from "../middlewares/admin_auth_v2";
import { upload } from "../config/multer.config";

const uploadFields = [
    { name: "review_images" }
];

router.put("/quick-verify-p-or-e", quickVerifyPhOrEmail);

router.post("/create-user", createUser);
router.post("/update-user", updateUser);
router.put("/get-user", verifyAdminToken, getUser);
// router.put("/get-user", getUser);
router.put("/get-user/dropdown", getUserDropDown);
router.get("/get-user/:id", getUserById);
router.post("/delete-multiple-user", verifyAdminToken, deleteUser);
router.put("/get-account-deleted-user", getdeletedUsers);

router.post("/delete-inactive-users", deleteInactiveUsers);

router.put("/status", getStatus);
router.put("/roles", getRoles);


router.put("/get-admin-logs", getAdminLogs);
router.put("/save-user-token", userToken);
router.post("/get-user-by-credentials", getUserByCredentials);
router.post("/get-users-credentials", getUsersCredentials);

// wallet
router.post("/create/wallet-order-id", verifyToken, createWalletOrderId);
// router.post("/create-wallet-transaction", verifyToken, createWalletTransaction);
router.get("/get-total-wallet-amount", verifyToken, getTotalWalletAmount);
router.get("/get-wallet-amount/:id", getTotalWalletAmount);
router.put("/wallet-transaction-details", verifyToken, walletTransactionDetails);
router.post("/gift-user-wallet-amount", verifyToken, giftWalletAmount);
router.put("/all-wallet-transaction-details", allWalletTransactionDetails);
router.get("/archive-wallet-transaction-details", verifyToken, getArchiveWalletTransaction)
router.get("/wallet-transactions/with-archive", verifyToken, getArchiveData)


// user shipping address
router.post("/add-shipping-address", verifyToken, addUserShippingAddresse);
router.post("/update-shipping-address", verifyToken, updateUserShippingAddresse);
router.post("/delete-shipping-address", verifyToken, deleteUserShippingAddresse);
router.get("/get-user-shipping-addresses", verifyToken, getUserShippingAddresses);
router.post("/get-user-address", getUserAddress);

// user billing address
router.post("/add-billing-address", verifyToken, addUserBillingAddresse);
// router.post("/add-billing-address2", addUserBillingAddresse);
router.post("/update-billing-address", verifyToken, updateUserBillingAddresse);
router.post("/delete-billing-address", verifyToken, deleteUserBillingAddresse);
router.get("/get-user-billing-addresses", verifyToken, getUserBillingAddresses);
// router.delete("/delete-role/:id", deleteRoleById);

// migration route
router.get("/run-user-migration", userDataMigration);
router.get("/get-template", getTemplates);
router.put("/update-billing-shipping-address", updateAddress);


// Admin and client side login
router.put("/user-find", userFind);
router.post("/signin-with-password", singInv1, setToken);
router.post("/signin-with-password-2", singInv12, setToken2);
router.post("/signin-with-otp", singInv2, setToken);
router.post("/signin-with-otp-2", singInv22, setToken2);
router.post("/signup-mobile-email-password", singUpv1, setToken);
router.post("/signup-mobile-email-password-2", singUpv12, setToken2);
router.post("/signup-mobile-email-otp", singUpv2, setToken);
router.post("/signup-mobile-email-otp-2", singUpv22, setToken2);
router.post("/send-otp", sendOtp);

router.post("/send-otp-sms", sendOtpSMS);
router.post("/verify-otp", verifyOTP, setNewToken); //[signin with otp + signup with otp]

router.get("/me", verifyToken, userDetails);
router.post("/me-2", userDetails2);
router.post("/get-user-by-credential", getUserByCredential);
router.post("/change-password", verifyToken, changePassword);
router.post("/change-account-details", verifyToken, changeAccountDetails);
router.post("/update-profile-picture", verifyToken, upload.single('profile_picture'), updateProfilePicture);
router.put("/delete-account", deactivateUser);
router.post("/verify-delete-account-otp", verifyDeactivationOTP);
router.post("/logout", verifyToken, userLogout);
router.post("/logout-all", verifyToken, userLogoutAll);

// order list
router.put("/order-list", verifyToken, userOrderList);

router.post("/request-user-data", sendRequest);
router.put("/get-request", getRequest);
router.post("/update-request", updateRequest);

// wish list + save for later + resently viewed
router.post("/create-wish-list", verifyToken, createWishList);
router.post("/delete-wish-list", verifyToken, deleteWishList);
router.put("/get-wish-list", verifyToken, getWishList);
router.put("/get-wish-list-ids", verifyToken, getWishListIds);

// review list
router.post("/create-user-review", verifyToken, createUserReview);
router.post("/update-user-review-image", verifyToken, upload.fields(uploadFields), updateUserReviewImage); //product image update
router.post("/update-user-review", verifyToken, updateUserReview);
router.post("/delete-user-review", verifyToken, deleteUserReview);
router.put("/get-user-review", verifyToken, getUserReview);
router.get("/get-user-review/:id", verifyToken, getUserReviewById);

router.get("/get-app-review", verifyToken, getAppReview);
router.post("/create-app-review", verifyToken, createAppReview);

// admin side review list
router.put("/get-all-user-review", getAllUserReview);
router.post("/update-review", updateReview);
router.post("/delete-multiple-reviews", deleteMultipleReviews);
router.post("/update-multiple-reviews-status", updateMultipleReviewsStatus);
router.post("/update-review-permission", updateReviewPermission);
router.get("/get-user-review-permission", getUserReviewPermission);

// admin side authentication
router.post("/signin-admin-with-password", singInAdminv1, setTokenForAdmin);
router.post("/signin-admin-with-password-2", singInAdminv12, setTokenForAdmin2);
router.get("/admin-me", verifyAdminToken, userDetails);
router.post("/update-admin-me", verifyAdminToken, updateUserDetails)
router.get("/admin-me-2", verifyAdminToken2, userDetails);
router.post("/set-reset-password-token", setResetToken);
router.post("/reset-password", resetPassword);

router.post("/delete-cookies", deleteCookies);


// clint site review list
router.put("/get-product-reviews", verifyToken, getProductReviews);

// search history 
router.get("/get-search-history", verifyToken, getSearchHistory);

export default router;