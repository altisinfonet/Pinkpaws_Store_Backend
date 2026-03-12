-- AlterTable
ALTER TABLE "tbl_nofity_mes" ADD COLUMN     "variation_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_nofity_mes" ADD CONSTRAINT "tbl_nofity_mes_variation_id_fkey" FOREIGN KEY ("variation_id") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
