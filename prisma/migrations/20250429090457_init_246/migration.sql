/*
  Warnings:

  - Added the required column `eligible` to the `tbl_app_reviews` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_app_reviews" ADD COLUMN     "eligible" BOOLEAN NOT NULL;
