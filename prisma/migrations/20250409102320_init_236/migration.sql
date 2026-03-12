/*
  Warnings:

  - You are about to drop the column `itemCode` on the `tbl_product_stocks` table. All the data in the column will be lost.
  - Added the required column `item_code` to the `tbl_product_stocks` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_product_stocks" DROP COLUMN "itemCode",
ADD COLUMN     "item_code" TEXT NOT NULL;
