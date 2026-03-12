-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "hsn_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_hsn_id_fkey" FOREIGN KEY ("hsn_id") REFERENCES "tbl_gsts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
