/*
  Warnings:

  - You are about to drop the `tbl_non_delivery_pincode` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tbl_non_delivery_pincode" DROP CONSTRAINT "tbl_non_delivery_pincode_store_location_id_fkey";

-- DropTable
DROP TABLE "tbl_non_delivery_pincode";

-- CreateTable
CREATE TABLE "tbl_biker_delivery_pincode" (
    "id" BIGSERIAL NOT NULL,
    "pincodes" TEXT[],
    "message" TEXT NOT NULL,
    "store_location_id" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_biker_delivery_pincode_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_biker_delivery_pincode" ADD CONSTRAINT "tbl_biker_delivery_pincode_store_location_id_fkey" FOREIGN KEY ("store_location_id") REFERENCES "tbl_store_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
