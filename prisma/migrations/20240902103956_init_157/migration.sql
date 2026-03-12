/*
  Warnings:

  - You are about to drop the column `promotional_discount_not_applicable_qty` on the `tbl_order_product_lookups` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_order_product_lookups" DROP COLUMN "promotional_discount_not_applicable_qty",
ADD COLUMN     "promotional_discount_applicable_qty" TEXT;
