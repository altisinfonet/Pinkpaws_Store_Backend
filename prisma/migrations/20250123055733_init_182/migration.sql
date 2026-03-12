/*
  Warnings:

  - Added the required column `updated_at` to the `tbl_abandoned_cart` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_abandoned_cart" ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;
