/*
  Warnings:

  - A unique constraint covering the columns `[hsn_no]` on the table `tbl_gsts` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tbl_gsts_hsn_no_key" ON "tbl_gsts"("hsn_no");
