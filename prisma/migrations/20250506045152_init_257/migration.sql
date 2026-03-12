/*
  Warnings:

  - Added the required column `status` to the `tbl_admin_log` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_admin_log" ADD COLUMN     "status" TEXT NOT NULL;
