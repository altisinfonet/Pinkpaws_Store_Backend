/*
  Warnings:

  - Changed the type of `min_spend` on the `tbl_coupon_usage_restictions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `max_spend` on the `tbl_coupon_usage_restictions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "tbl_coupon_usage_restictions" DROP COLUMN "min_spend",
ADD COLUMN     "min_spend" INTEGER NOT NULL,
DROP COLUMN "max_spend",
ADD COLUMN     "max_spend" INTEGER NOT NULL;
