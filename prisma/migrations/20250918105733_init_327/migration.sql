/*
  Warnings:

  - You are about to drop the column `balance` on the `tbl_giftcards` table. All the data in the column will be lost.
  - You are about to drop the column `min_order_value` on the `tbl_giftcards` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_giftcards" DROP COLUMN "balance",
DROP COLUMN "min_order_value";
