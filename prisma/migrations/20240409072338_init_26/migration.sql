/*
  Warnings:

  - You are about to drop the `tbl_new_arrivals` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_new_arrivals" DROP CONSTRAINT "tbl_new_arrivals_product_id_fkey";

-- DropTable
DROP TABLE "tbl_new_arrivals";

-- CreateTable
CREATE TABLE "tbl_new_arrival_ranks" (
    "id" BIGSERIAL NOT NULL,
    "ranking" INTEGER NOT NULL,

    CONSTRAINT "tbl_new_arrival_ranks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_new_arrival_products" (
    "id" BIGSERIAL NOT NULL,
    "new_arrival_rank_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_new_arrival_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_arrival_ranks_ranking_key" ON "tbl_new_arrival_ranks"("ranking");

-- CreateIndex
CREATE INDEX "tbl_new_arrival_ranks_id_idx" ON "tbl_new_arrival_ranks"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_arrival_products_new_arrival_rank_id_key" ON "tbl_new_arrival_products"("new_arrival_rank_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_arrival_products_product_id_key" ON "tbl_new_arrival_products"("product_id");

-- CreateIndex
CREATE INDEX "tbl_new_arrival_products_id_product_id_idx" ON "tbl_new_arrival_products"("id", "product_id");

-- AddForeignKey
ALTER TABLE "tbl_new_arrival_products" ADD CONSTRAINT "tbl_new_arrival_products_new_arrival_rank_id_fkey" FOREIGN KEY ("new_arrival_rank_id") REFERENCES "tbl_new_arrival_ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_new_arrival_products" ADD CONSTRAINT "tbl_new_arrival_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
