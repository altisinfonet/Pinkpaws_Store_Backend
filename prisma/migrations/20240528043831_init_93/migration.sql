/*
  Warnings:

  - Added the required column `product_id` to the `tbl_product_videos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_product_videos" ADD COLUMN     "product_id" BIGINT NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_product_videos" ADD CONSTRAINT "tbl_product_videos_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
