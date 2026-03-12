/*
  Warnings:

  - A unique constraint covering the columns `[product_id,customer_id]` on the table `tbe_carts` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbe_carts_product_id_customer_id_key" ON "tbe_carts"("product_id", "customer_id");
