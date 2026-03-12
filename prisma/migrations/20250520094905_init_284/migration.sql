/*
  Warnings:

  - Added the required column `attribute_id` to the `tbl_popular_brands` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_popular_brands" ADD COLUMN     "attribute_id" BIGINT NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_popular_brands" ADD CONSTRAINT "tbl_popular_brands_attribute_id_fkey" FOREIGN KEY ("attribute_id") REFERENCES "tbl_product_attributes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
