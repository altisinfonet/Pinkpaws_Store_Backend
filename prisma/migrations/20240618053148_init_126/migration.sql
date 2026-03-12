/*
  Warnings:

  - You are about to drop the column `is_active` on the `tbl_home_banners` table. All the data in the column will be lost.
  - You are about to drop the column `sub_title` on the `tbl_home_banners` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_home_banners" DROP COLUMN "is_active",
DROP COLUMN "sub_title",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
