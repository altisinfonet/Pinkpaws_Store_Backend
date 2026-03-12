/*
  Warnings:

  - You are about to drop the column `discount_tax` on the `tbl_order_status` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_order_status" DROP COLUMN "discount_tax",
ADD COLUMN     "discount_cb_to_wallet" DECIMAL(65,30);
