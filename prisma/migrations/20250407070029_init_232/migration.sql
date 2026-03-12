/*
  Warnings:

  - A unique constraint covering the columns `[site_code]` on the table `tbl_store_locations` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "tbl_product_stocks" (
    "id" BIGSERIAL NOT NULL,
    "itemCode" TEXT NOT NULL,
    "closing_stock_qty" DECIMAL(65,30) NOT NULL,
    "site_code" INTEGER NOT NULL,
    "lastmodifiedon" TIMESTAMP(3) NOT NULL,
    "min_expiry_date" TIMESTAMP(3),
    "max_expiry_date" TIMESTAMP(3),

    CONSTRAINT "tbl_product_stocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_stocks_id_key" ON "tbl_product_stocks"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_store_locations_site_code_key" ON "tbl_store_locations"("site_code");
