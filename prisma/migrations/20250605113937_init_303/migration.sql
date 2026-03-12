/*
  Warnings:

  - A unique constraint covering the columns `[order_id]` on the table `tbl_delivery_info` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_delivery_info_order_id_key" ON "tbl_delivery_info"("order_id");
