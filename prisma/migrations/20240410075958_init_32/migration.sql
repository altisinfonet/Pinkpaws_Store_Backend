-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_with_categories_category_id_key";

-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_with_emails_email_key";

-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_with_products_product_id_key";

-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_without_categories_category_id_key";

-- DropIndex
DROP INDEX "tbl_coupon_usage_restictions_without_products_product_id_key";

-- CreateTable
CREATE TABLE "tbl_otp" (
    "id" BIGSERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "OTP" TEXT NOT NULL,

    CONSTRAINT "tbl_otp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_otp_id_email_phone_OTP_idx" ON "tbl_otp"("id", "email", "phone", "OTP");
