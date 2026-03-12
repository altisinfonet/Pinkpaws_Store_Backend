-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "max_price" DECIMAL(10,2) DEFAULT 0,
ADD COLUMN     "min_price" DECIMAL(10,2) DEFAULT 0;
