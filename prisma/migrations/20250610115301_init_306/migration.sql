-- AlterTable
ALTER TABLE "tbe_carts" ADD COLUMN     "bundle_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbe_carts" ADD CONSTRAINT "tbe_carts_bundle_id_fkey" FOREIGN KEY ("bundle_id") REFERENCES "tbl_product_bundle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
