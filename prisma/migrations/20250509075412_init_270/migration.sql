/*
  Warnings:

  - A unique constraint covering the columns `[product_id]` on the table `tbl_offers` will be added. If there are existing duplicate values, this will fail.
  - Made the column `product_id` on table `tbl_offers` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "tbl_offers" DROP CONSTRAINT "tbl_offers_product_id_fkey";

-- AlterTable
ALTER TABLE "tbl_offers" ALTER COLUMN "product_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_offers_product_id_key" ON "tbl_offers"("product_id");

-- AddForeignKey
ALTER TABLE "tbl_offers" ADD CONSTRAINT "tbl_offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
