-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_categories_category_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" DROP CONSTRAINT "tbl_coupon_usage_restictions_with_products_product_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" DROP CONSTRAINT "tbl_coupon_usage_restictions_without_categories_category_i_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_products" DROP CONSTRAINT "tbl_coupon_usage_restictions_without_products_product_id_fkey";

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_categories_category_i_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
