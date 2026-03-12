/*
  Warnings:

  - You are about to drop the column `price` on the `tbl_order_awb_numbers` table. All the data in the column will be lost.
  - You are about to drop the column `reference_number` on the `tbl_order_awb_numbers` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_order_awb_numbers" DROP COLUMN "price",
DROP COLUMN "reference_number",
ADD COLUMN     "box_number" TEXT,
ADD COLUMN     "declared_value" TEXT,
ALTER COLUMN "num_pieces" SET DATA TYPE TEXT;
