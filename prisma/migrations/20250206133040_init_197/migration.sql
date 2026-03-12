/*
  Warnings:

  - Added the required column `date_modified` to the `tbl_product_article_genesys` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_product_article_genesys" ADD COLUMN     "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "date_modified" TIMESTAMP(3) NOT NULL;
