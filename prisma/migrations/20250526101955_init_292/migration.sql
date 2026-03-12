/*
  Warnings:

  - You are about to drop the `tbl_biker_delivery_pincode` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_biker_delivery_pincode" DROP CONSTRAINT "tbl_biker_delivery_pincode_store_location_id_fkey";

-- DropTable
DROP TABLE "tbl_biker_delivery_pincode";
