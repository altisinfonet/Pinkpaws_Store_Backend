/*
  Warnings:

  - You are about to drop the column `backorder_id` on the `tbl_product_variations` table. All the data in the column will be lost.
  - You are about to drop the column `backorderId` on the `tbl_products` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_product_variations" DROP CONSTRAINT "tbl_product_variations_backorder_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_products" DROP CONSTRAINT "tbl_products_backorderId_fkey";

-- AlterTable
ALTER TABLE "tbl_product_variations" DROP COLUMN "backorder_id",
ADD COLUMN     "backorders" TEXT;

-- AlterTable
ALTER TABLE "tbl_products" DROP COLUMN "backorderId";
