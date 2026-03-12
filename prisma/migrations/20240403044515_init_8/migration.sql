/*
  Warnings:

  - Made the column `order_id` on table `tbl_order_status` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "tbl_order_status" DROP CONSTRAINT "tbl_order_status_order_id_fkey";

-- AlterTable
ALTER TABLE "tbl_order_status" ALTER COLUMN "order_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
