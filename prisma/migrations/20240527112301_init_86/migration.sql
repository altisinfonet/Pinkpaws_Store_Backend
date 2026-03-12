-- AlterTable
ALTER TABLE "tbl_product_variations" ADD COLUMN     "availability_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "height" DOUBLE PRECISION,
ADD COLUMN     "length" DOUBLE PRECISION,
ADD COLUMN     "width" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "tbl_products" ADD COLUMN     "backorder__availability_date" TIMESTAMP(3),
ADD COLUMN     "country_of_origin" TEXT,
ADD COLUMN     "importer_name" TEXT,
ADD COLUMN     "returnable" BOOLEAN NOT NULL DEFAULT false;
