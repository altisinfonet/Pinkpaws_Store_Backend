/*
  Warnings:

  - You are about to alter the column `discount_amount` on the `tbl_product_variations` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,2)`.
  - You are about to alter the column `discount_amount` on the `tbl_products` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,2)`.

*/
-- AlterTable
ALTER TABLE "tbl_product_variations" ALTER COLUMN "discount_amount" DROP NOT NULL,
ALTER COLUMN "discount_amount" SET DEFAULT 0,
ALTER COLUMN "discount_amount" SET DATA TYPE DECIMAL(10,2);

-- AlterTable
ALTER TABLE "tbl_products" ALTER COLUMN "discount_amount" DROP NOT NULL,
ALTER COLUMN "discount_amount" SET DEFAULT 0,
ALTER COLUMN "discount_amount" SET DATA TYPE DECIMAL(10,2);
