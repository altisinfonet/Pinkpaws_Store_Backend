/*
  Warnings:

  - A unique constraint covering the columns `[attribute_id]` on the table `tbl_popular_brands` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_popular_brands_attribute_id_key" ON "tbl_popular_brands"("attribute_id");
