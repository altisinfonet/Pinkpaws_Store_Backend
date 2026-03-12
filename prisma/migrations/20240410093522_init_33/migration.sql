/*
  Warnings:

  - Added the required column `ex_date` to the `tbl_otp` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_otp" ADD COLUMN     "ex_date" TIMESTAMP(3) NOT NULL;
