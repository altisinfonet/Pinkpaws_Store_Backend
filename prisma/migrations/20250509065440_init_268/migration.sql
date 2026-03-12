-- AlterTable
ALTER TABLE "tbl_product_variations" ADD COLUMN     "discount_range_id" BIGINT;

-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "discount_range_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_discount_range_id_fkey" FOREIGN KEY ("discount_range_id") REFERENCES "tbl_woo_discount_ranges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_discount_range_id_fkey" FOREIGN KEY ("discount_range_id") REFERENCES "tbl_woo_discount_ranges"("id") ON DELETE SET NULL ON UPDATE CASCADE;
