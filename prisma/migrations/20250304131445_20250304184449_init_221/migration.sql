/*
  Warnings:

  - Made the column `store_location_id` on table `tbl_non_delivery_pincode` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "tbl_non_delivery_pincode" DROP CONSTRAINT "tbl_non_delivery_pincode_store_location_id_fkey";

-- AlterTable
ALTER TABLE "tbl_non_delivery_pincode" ALTER COLUMN "store_location_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_non_delivery_pincode" ADD CONSTRAINT "tbl_non_delivery_pincode_store_location_id_fkey" FOREIGN KEY ("store_location_id") REFERENCES "tbl_store_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
