/*
  Warnings:

  - You are about to alter the column `discount_cb_to_wallet` on the `tbl_order_status` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Decimal(10,2)`.

*/
-- AlterTable
ALTER TABLE "tbl_order_status" ALTER COLUMN "discount_cb_to_wallet" SET DEFAULT 0,
ALTER COLUMN "discount_cb_to_wallet" SET DATA TYPE DECIMAL(10,2);
