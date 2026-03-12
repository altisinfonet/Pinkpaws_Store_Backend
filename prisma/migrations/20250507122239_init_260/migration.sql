/*
  Warnings:

  - A unique constraint covering the columns `[category_id]` on the table `tbl_show_home_page_category` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_show_home_page_category_category_id_key" ON "tbl_show_home_page_category"("category_id");
