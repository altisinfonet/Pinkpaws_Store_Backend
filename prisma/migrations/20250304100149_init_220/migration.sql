-- AlterTable
ALTER TABLE "tbl_non_delivery_pincode" ADD COLUMN     "store_location_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_non_delivery_pincode" ADD CONSTRAINT "tbl_non_delivery_pincode_store_location_id_fkey" FOREIGN KEY ("store_location_id") REFERENCES "tbl_store_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
