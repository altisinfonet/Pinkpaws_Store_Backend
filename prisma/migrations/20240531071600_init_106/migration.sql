/*
  Warnings:

  - You are about to drop the column `backorder_id` on the `tbl_products` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_products" DROP CONSTRAINT "tbl_products_backorder_id_fkey";

-- AlterTable
ALTER TABLE "tbl_products" DROP COLUMN "backorder_id",
ADD COLUMN     "backorderId" BIGINT,
ADD COLUMN     "backorders" TEXT;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_backorderId_fkey" FOREIGN KEY ("backorderId") REFERENCES "tbl_product_backorders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
