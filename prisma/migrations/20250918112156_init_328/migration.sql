/*
  Warnings:

  - A unique constraint covering the columns `[user_id]` on the table `tbl_giftcard_wallet` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_giftcard_wallet_user_id_key" ON "tbl_giftcard_wallet"("user_id");
