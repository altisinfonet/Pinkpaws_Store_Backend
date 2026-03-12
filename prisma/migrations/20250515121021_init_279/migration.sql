/*
  Warnings:

  - You are about to drop the `tbl_home_page_section` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_home_page_section" DROP CONSTRAINT "tbl_home_page_section_category_id_fkey";

-- DropTable
DROP TABLE "tbl_home_page_section";

-- CreateTable
CREATE TABLE "tbl_home_page_cat_category" (
    "id" BIGSERIAL NOT NULL,
    "rank" INTEGER NOT NULL,
    "category_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_home_page_cat_category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_home_page_cat_category_category_id_key" ON "tbl_home_page_cat_category"("category_id");

-- AddForeignKey
ALTER TABLE "tbl_home_page_cat_category" ADD CONSTRAINT "tbl_home_page_cat_category_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
