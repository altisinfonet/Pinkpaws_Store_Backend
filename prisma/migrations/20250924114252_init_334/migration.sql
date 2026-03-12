/*
  Warnings:

  - You are about to drop the column `card_id` on the `tbl_giftcard_transactions` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_giftcard_transactions" DROP CONSTRAINT "tbl_giftcard_transactions_card_id_fkey";

-- DropIndex
DROP INDEX "tbl_giftcard_transactions_card_id_order_id_current_amount_u_idx";

-- AlterTable
ALTER TABLE "tbl_giftcard_transactions" DROP COLUMN "card_id",
ADD COLUMN     "card" TEXT,
ADD COLUMN     "giftCardId" BIGINT;

-- CreateIndex
CREATE INDEX "tbl_giftcard_transactions_order_id_current_amount_user_id_idx" ON "tbl_giftcard_transactions"("order_id", "current_amount", "user_id");

-- AddForeignKey
ALTER TABLE "tbl_giftcard_transactions" ADD CONSTRAINT "tbl_giftcard_transactions_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "tbl_giftcards"("id") ON DELETE SET NULL ON UPDATE CASCADE;
