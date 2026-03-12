-- DropForeignKey
ALTER TABLE "tbl_offers" DROP CONSTRAINT "tbl_offers_product_id_fkey";

-- AlterTable
ALTER TABLE "tbl_offers" ALTER COLUMN "product_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_offers" ADD CONSTRAINT "tbl_offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
