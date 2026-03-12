/*
  Warnings:

  - Added the required column `unavailable_product_ids` to the `tbl_cart_item_holding` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_cart_item_holding" ADD COLUMN     "unavailable_product_ids" TEXT NOT NULL;
