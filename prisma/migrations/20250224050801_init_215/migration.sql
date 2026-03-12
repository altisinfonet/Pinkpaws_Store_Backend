-- DropForeignKey
ALTER TABLE "tbl_product_dimensions" DROP CONSTRAINT "tbl_product_dimensions_product_id_fkey";

-- AlterTable
ALTER TABLE "tbl_product_dimensions" ALTER COLUMN "product_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_product_dimensions" ADD CONSTRAINT "tbl_product_dimensions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
