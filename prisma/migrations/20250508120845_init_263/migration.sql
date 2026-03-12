/*
  Warnings:

  - Added the required column `rank` to the `tbl_order_cancellation_reasons` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_order_cancellation_reasons" ADD COLUMN     "rank" INTEGER NOT NULL;
