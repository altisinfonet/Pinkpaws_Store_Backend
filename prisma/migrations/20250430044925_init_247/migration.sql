/*
  Warnings:

  - You are about to drop the column `product_id` on the `tbl_product_article_genesys` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_product_article_genesys" DROP CONSTRAINT "tbl_product_article_genesys_product_id_fkey";

-- AlterTable
ALTER TABLE "tbl_product_article_genesys" DROP COLUMN "product_id";
