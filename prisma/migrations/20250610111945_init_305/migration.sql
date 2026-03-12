/*
  Warnings:

  - You are about to drop the column `discount` on the `tbl_product_bundle` table. All the data in the column will be lost.
  - Added the required column `amount` to the `tbl_product_bundle` table without a default value. This is not possible if the table is not empty.
  - Added the required column `discount_type` to the `tbl_product_bundle` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_product_bundle" DROP COLUMN "discount",
ADD COLUMN     "amount" INTEGER NOT NULL,
ADD COLUMN     "discount_type" "CouponSchema" NOT NULL;
