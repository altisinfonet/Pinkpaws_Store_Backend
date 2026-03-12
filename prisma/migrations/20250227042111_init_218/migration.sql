-- AlterTable
ALTER TABLE "tbl_product_variations" ADD COLUMN     "batch_available" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "batch_available" BOOLEAN NOT NULL DEFAULT false;
