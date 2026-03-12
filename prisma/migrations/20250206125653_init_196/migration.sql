/*
  Warnings:

  - A unique constraint covering the columns `[group_code_genesys]` on the table `tbl_product_categories` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_product_categories" ADD COLUMN     "group_code_genesys" BIGINT;

-- CreateTable
CREATE TABLE "tbl_product_article_genesys" (
    "id" BIGSERIAL NOT NULL,
    "article_name" TEXT NOT NULL,
    "article_code" BIGINT NOT NULL,

    CONSTRAINT "tbl_product_article_genesys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_article_genesys_article_code_key" ON "tbl_product_article_genesys"("article_code");

-- CreateIndex
CREATE INDEX "tbl_product_article_genesys_id_article_code_idx" ON "tbl_product_article_genesys"("id", "article_code");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_article_genesys_id_key" ON "tbl_product_article_genesys"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_categories_group_code_genesys_key" ON "tbl_product_categories"("group_code_genesys");
