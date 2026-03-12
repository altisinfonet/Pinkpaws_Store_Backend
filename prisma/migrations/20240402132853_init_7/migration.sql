/*
  Warnings:

  - You are about to drop the column `status_id` on the `tbl_order_status` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_order_status" DROP CONSTRAINT "tbl_order_status_status_id_fkey";

-- AlterTable
ALTER TABLE "tbl_order_status" DROP COLUMN "status_id";
