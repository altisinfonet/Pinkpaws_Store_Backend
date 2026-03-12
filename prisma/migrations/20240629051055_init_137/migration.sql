/*
  Warnings:

  - You are about to drop the column `page_id` on the `tbl_feature_sections` table. All the data in the column will be lost.
  - You are about to drop the `_FeatureSectionToProduct` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_FeatureSectionToProduct" DROP CONSTRAINT "_FeatureSectionToProduct_A_fkey";

-- DropForeignKey
ALTER TABLE "_FeatureSectionToProduct" DROP CONSTRAINT "_FeatureSectionToProduct_B_fkey";

-- DropForeignKey
ALTER TABLE "tbl_feature_sections" DROP CONSTRAINT "tbl_feature_sections_page_id_fkey";

-- AlterTable
ALTER TABLE "tbl_feature_sections" DROP COLUMN "page_id";

-- DropTable
DROP TABLE "_FeatureSectionToProduct";

-- CreateTable
CREATE TABLE "tbl_feature_section_products" (
    "id" BIGSERIAL NOT NULL,
    "feature_seaction_id" BIGINT NOT NULL,
    "product_id" BIGINT,
    "feature_rank" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_feature_section_products_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_feature_section_products" ADD CONSTRAINT "tbl_feature_section_products_feature_seaction_id_fkey" FOREIGN KEY ("feature_seaction_id") REFERENCES "tbl_feature_sections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_feature_section_products" ADD CONSTRAINT "tbl_feature_section_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
