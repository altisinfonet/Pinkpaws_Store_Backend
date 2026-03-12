/*
  Warnings:

  - You are about to drop the column `is_active` on the `tbl_best_seller_banners` table. All the data in the column will be lost.
  - You are about to drop the column `page_id` on the `tbl_best_seller_banners` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_best_seller_banners" DROP CONSTRAINT "tbl_best_seller_banners_page_id_fkey";

-- AlterTable
ALTER TABLE "tbl_best_seller_banners" DROP COLUMN "is_active",
DROP COLUMN "page_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "title" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "status_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "tbl_home_banners" ALTER COLUMN "status_id" DROP DEFAULT;
