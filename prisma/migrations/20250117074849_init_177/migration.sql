-- AlterTable
ALTER TABLE "tbl_order_wallets" ADD COLUMN     "refunded" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "tbl_theam_options" ADD COLUMN     "support_whatsapp" TEXT;
