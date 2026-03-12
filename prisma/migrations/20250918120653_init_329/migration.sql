/*
  Warnings:

  - You are about to drop the `tbl_giftcard_wallet` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_giftcard_wallet" DROP CONSTRAINT "tbl_giftcard_wallet_user_id_fkey";

-- AlterTable
ALTER TABLE "tbl_giftcards" ADD COLUMN     "balance" DECIMAL(8,2) NOT NULL DEFAULT 0,
ADD COLUMN     "min_order_value" DECIMAL(8,2) DEFAULT 0;

-- DropTable
DROP TABLE "tbl_giftcard_wallet";
