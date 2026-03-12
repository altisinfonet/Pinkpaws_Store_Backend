-- AlterTable
ALTER TABLE "tbl_wallet_transactions" ADD COLUMN     "currency" TEXT,
ADD COLUMN     "payment_method" TEXT,
ADD COLUMN     "transaction_id" TEXT;
