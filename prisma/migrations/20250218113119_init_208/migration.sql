/*
  Warnings:

  - A unique constraint covering the columns `[pink_id]` on the table `tbl_wallet_transactions` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_wallet_transactions" ADD COLUMN     "pink_id" BIGINT;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_wallet_transactions_pink_id_key" ON "tbl_wallet_transactions"("pink_id");
