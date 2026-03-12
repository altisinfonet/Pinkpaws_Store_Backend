/*
  Warnings:

  - A unique constraint covering the columns `[product_id]` on the table `tbl_product_dimensions` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[productVariationId]` on the table `tbl_product_dimensions` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_product_dimensions" ADD COLUMN     "dimension_unit" TEXT,
ALTER COLUMN "length" DROP NOT NULL,
ALTER COLUMN "width" DROP NOT NULL,
ALTER COLUMN "height" DROP NOT NULL;

-- AlterTable
ALTER TABLE "tbl_product_variations" ADD COLUMN     "weight_unit" TEXT;

-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "weight_unit" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_dimensions_product_id_key" ON "tbl_product_dimensions"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_dimensions_productVariationId_key" ON "tbl_product_dimensions"("productVariationId");
