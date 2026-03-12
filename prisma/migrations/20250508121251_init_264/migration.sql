/*
  Warnings:

  - You are about to drop the column `created_at` on the `tbl_order_cancellation_reasons` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_order_cancellation_reasons" DROP COLUMN "created_at",
ADD COLUMN     "status_id" BIGINT NOT NULL DEFAULT 1;

-- AddForeignKey
ALTER TABLE "tbl_order_cancellation_reasons" ADD CONSTRAINT "tbl_order_cancellation_reasons_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
