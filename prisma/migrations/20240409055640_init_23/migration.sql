/*
  Warnings:

  - You are about to drop the column `page_id` on the `tbl_best_sellings` table. All the data in the column will be lost.
  - You are about to drop the column `page_id` on the `tbl_new_arrivals` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_best_sellings" DROP CONSTRAINT "tbl_best_sellings_page_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_new_arrivals" DROP CONSTRAINT "tbl_new_arrivals_page_id_fkey";

-- AlterTable
ALTER TABLE "tbl_best_sellings" DROP COLUMN "page_id";

-- AlterTable
ALTER TABLE "tbl_new_arrivals" DROP COLUMN "page_id";
