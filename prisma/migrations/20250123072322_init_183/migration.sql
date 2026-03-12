/*
  Warnings:

  - Added the required column `notification_count` to the `tbl_abandoned_cart` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_abandoned_cart" ADD COLUMN     "notification_count" INTEGER NOT NULL;
