/*
  Warnings:

  - You are about to drop the column `discount_range_id` on the `tbl_product_variations` table. All the data in the column will be lost.
  - You are about to drop the column `discount_range_id` on the `tbl_products` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_product_variations" DROP CONSTRAINT "tbl_product_variations_discount_range_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_products" DROP CONSTRAINT "tbl_products_discount_range_id_fkey";

-- AlterTable
ALTER TABLE "tbl_product_variations" DROP COLUMN "discount_range_id",
ADD COLUMN     "discount_id" BIGINT;

-- AlterTable
ALTER TABLE "tbl_products" DROP COLUMN "discount_range_id",
ADD COLUMN     "discount_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_discount_id_fkey" FOREIGN KEY ("discount_id") REFERENCES "tbl_woo_discounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_discount_id_fkey" FOREIGN KEY ("discount_id") REFERENCES "tbl_woo_discounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
