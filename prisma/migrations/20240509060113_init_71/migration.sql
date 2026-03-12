/*
  Warnings:

  - Added the required column `transaction_type` to the `tbl_wallet_transactions` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('CREDIT', 'DEBIT');

-- AlterTable
ALTER TABLE "tbl_wallet_transactions" ADD COLUMN     "transaction_type" "TransactionType" NOT NULL,
ALTER COLUMN "user_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "tbl_wallets" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT,
    "total_amount" INTEGER NOT NULL,

    CONSTRAINT "tbl_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_wallets_id_idx" ON "tbl_wallets"("id");

-- AddForeignKey
ALTER TABLE "tbl_wallet_transactions" ADD CONSTRAINT "tbl_wallet_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_wallets" ADD CONSTRAINT "tbl_wallets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
