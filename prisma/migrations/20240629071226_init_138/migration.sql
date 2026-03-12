/*
  Warnings:

  - You are about to drop the column `feature_seaction_id` on the `tbl_feature_section_products` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_feature_section_products" DROP CONSTRAINT "tbl_feature_section_products_feature_seaction_id_fkey";

-- AlterTable
ALTER TABLE "tbl_feature_section_products" DROP COLUMN "feature_seaction_id";

-- AlterTable
ALTER TABLE "tbl_feature_sections" ADD COLUMN     "page_id" BIGINT NOT NULL DEFAULT 1;

-- AddForeignKey
ALTER TABLE "tbl_feature_sections" ADD CONSTRAINT "tbl_feature_sections_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
