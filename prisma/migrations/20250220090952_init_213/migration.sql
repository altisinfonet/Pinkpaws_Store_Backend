/*
  Warnings:

  - A unique constraint covering the columns `[sku]` on the table `tbl_product_variations` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[itemCode]` on the table `tbl_product_variations` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[sku]` on the table `tbl_products` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[itemCode]` on the table `tbl_products` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_order_status" ADD COLUMN     "store_location_id" BIGINT;

-- AlterTable
ALTER TABLE "tbl_store_locations" ADD COLUMN     "site_code" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_sku_key" ON "tbl_product_variations"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_itemCode_key" ON "tbl_product_variations"("itemCode");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_products_sku_key" ON "tbl_products"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_products_itemCode_key" ON "tbl_products"("itemCode");

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_store_location_id_fkey" FOREIGN KEY ("store_location_id") REFERENCES "tbl_store_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
