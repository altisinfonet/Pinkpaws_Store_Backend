-- AlterTable
ALTER TABLE "tbl_wallet_transactions" ALTER COLUMN "order_id" DROP NOT NULL,
ALTER COLUMN "payment_id" DROP NOT NULL;
