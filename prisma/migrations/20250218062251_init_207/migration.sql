/*
  Warnings:

  - A unique constraint covering the columns `[pink_id]` on the table `tbl_coupons` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_coupons" ADD COLUMN     "pink_id" BIGINT;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupons_pink_id_key" ON "tbl_coupons"("pink_id");
