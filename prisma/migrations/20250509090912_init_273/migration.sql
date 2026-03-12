/*
  Warnings:

  - You are about to drop the column `cancellation_reason_id` on the `tbl_order_notes` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_order_notes" DROP CONSTRAINT "tbl_order_notes_cancellation_reason_id_fkey";

-- AlterTable
ALTER TABLE "tbl_order_notes" DROP COLUMN "cancellation_reason_id";

-- AlterTable
ALTER TABLE "tbl_order_status" ADD COLUMN     "cancellation_reason_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_cancellation_reason_id_fkey" FOREIGN KEY ("cancellation_reason_id") REFERENCES "tbl_order_cancellation_reasons"("id") ON DELETE SET NULL ON UPDATE CASCADE;
