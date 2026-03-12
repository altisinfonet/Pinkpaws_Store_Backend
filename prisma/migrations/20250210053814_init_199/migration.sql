/*
  Warnings:

  - A unique constraint covering the columns `[pink_id]` on the table `tbl_product_variations` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_pink_id_key" ON "tbl_product_variations"("pink_id");
