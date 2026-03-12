/*
  Warnings:

  - A unique constraint covering the columns `[ranking]` on the table `tbl_best_sellings` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ranking]` on the table `tbl_new_arrivals` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "tbl_best_sellings_id_idx";

-- DropIndex
DROP INDEX "tbl_new_arrivals_id_idx";

-- CreateIndex
CREATE UNIQUE INDEX "tbl_best_sellings_ranking_key" ON "tbl_best_sellings"("ranking");

-- CreateIndex
CREATE INDEX "tbl_best_sellings_id_product_id_idx" ON "tbl_best_sellings"("id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_arrivals_ranking_key" ON "tbl_new_arrivals"("ranking");

-- CreateIndex
CREATE INDEX "tbl_new_arrivals_id_product_id_idx" ON "tbl_new_arrivals"("id", "product_id");
