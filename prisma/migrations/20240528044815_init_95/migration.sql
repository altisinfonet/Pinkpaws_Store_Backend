/*
  Warnings:

  - A unique constraint covering the columns `[pink_id]` on the table `tbl_product_variations` will be added. If there are existing duplicate values, this will fail.
  - Made the column `pink_id` on table `tbl_product_variations` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "tbl_product_variations" ALTER COLUMN "pink_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_pink_id_key" ON "tbl_product_variations"("pink_id");
