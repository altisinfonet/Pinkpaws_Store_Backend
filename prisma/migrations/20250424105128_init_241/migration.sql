/*
  Warnings:

  - You are about to drop the column `box_number` on the `tbl_order_awb_numbers` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_order_awb_numbers" DROP COLUMN "box_number",
ADD COLUMN     "pieces_referance_number" TEXT;
