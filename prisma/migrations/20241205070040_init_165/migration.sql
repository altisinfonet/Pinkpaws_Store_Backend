/*
  Warnings:

  - Added the required column `rank` to the `tbl_faq_module` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rank` to the `tbl_faqs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_faq_module" ADD COLUMN     "rank" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "tbl_faqs" ADD COLUMN     "rank" BIGINT NOT NULL;
