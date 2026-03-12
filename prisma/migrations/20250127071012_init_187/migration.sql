/*
  Warnings:

  - You are about to drop the column `refunded` on the `tbl_order_wallets` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_order_wallets" DROP COLUMN "refunded";

-- AlterTable
ALTER TABLE "tbl_wallet_transactions" ADD COLUMN     "order_wallet_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_wallet_transactions" ADD CONSTRAINT "tbl_wallet_transactions_order_wallet_id_fkey" FOREIGN KEY ("order_wallet_id") REFERENCES "tbl_order_wallets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
