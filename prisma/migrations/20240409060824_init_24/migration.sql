/*
  Warnings:

  - A unique constraint covering the columns `[product_id]` on the table `tbl_best_sellings` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[product_id]` on the table `tbl_new_arrivals` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_best_sellings_product_id_key" ON "tbl_best_sellings"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_arrivals_product_id_key" ON "tbl_new_arrivals"("product_id");
