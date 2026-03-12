-- AlterTable
ALTER TABLE "tbl_product_variations" ADD COLUMN     "discount_amount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "discount_amount" INTEGER NOT NULL DEFAULT 0;
