-- AlterTable
ALTER TABLE "tbl_products" ALTER COLUMN "status_id" SET DEFAULT 3,
ALTER COLUMN "low_stock_threshold" DROP NOT NULL;
