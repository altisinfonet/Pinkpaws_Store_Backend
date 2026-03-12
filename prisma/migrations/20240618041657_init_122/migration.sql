/*
  Warnings:

  - You are about to drop the column `page_id` on the `tbl_home_banners` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_home_banners" DROP CONSTRAINT "tbl_home_banners_page_id_fkey";

-- DropIndex
DROP INDEX "tbl_home_banners_page_id_idx";

-- AlterTable
ALTER TABLE "tbl_home_banners" DROP COLUMN "page_id",
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true;
