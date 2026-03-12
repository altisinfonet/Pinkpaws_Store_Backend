-- AlterTable
ALTER TABLE "tbl_product_article_genesys" ADD COLUMN     "product_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_product_article_genesys" ADD CONSTRAINT "tbl_product_article_genesys_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
