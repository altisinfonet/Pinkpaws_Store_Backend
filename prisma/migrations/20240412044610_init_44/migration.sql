-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_categories_res_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_emails" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_emails_res_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_products_product_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_products_res_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" DROP CONSTRAINT "tbl_coupon_usage_restictions_without_categories_res_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_products" DROP CONSTRAINT "tbl_coupon_usage_restictions_without_products_res_id_fkey";

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_products_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_products_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_categories_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_categories_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_emails" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_emails_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
