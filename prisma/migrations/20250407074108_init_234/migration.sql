/*
  Warnings:

  - You are about to alter the column `closing_stock_qty` on the `tbl_product_stocks` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `DoublePrecision`.

*/
-- AlterTable
ALTER TABLE "tbl_product_stocks" ALTER COLUMN "closing_stock_qty" SET DATA TYPE DOUBLE PRECISION;
