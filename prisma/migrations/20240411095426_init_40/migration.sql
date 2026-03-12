/*
  Warnings:

  - Added the required column `product_id` to the `tbl_user_reviews` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_user_reviews" ADD COLUMN     "product_id" BIGINT NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_user_reviews" ADD CONSTRAINT "tbl_user_reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
