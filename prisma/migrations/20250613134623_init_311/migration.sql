-- AlterTable
ALTER TABLE "tbl_order_product_lookups" ADD COLUMN     "bundle_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_order_product_lookups" ADD CONSTRAINT "tbl_order_product_lookups_bundle_id_fkey" FOREIGN KEY ("bundle_id") REFERENCES "tbl_product_bundle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
