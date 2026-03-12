/*
  Warnings:

  - Made the column `parent_one` on table `tbl_product_categories` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "tbl_product_categories" ALTER COLUMN "parent_one" SET NOT NULL;
