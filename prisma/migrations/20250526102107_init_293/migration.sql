-- CreateTable
CREATE TABLE "tbl_biker_delivery_pincode" (
    "id" BIGSERIAL NOT NULL,
    "pincode" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "store_location_id" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_biker_delivery_pincode_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_biker_delivery_pincode" ADD CONSTRAINT "tbl_biker_delivery_pincode_store_location_id_fkey" FOREIGN KEY ("store_location_id") REFERENCES "tbl_store_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
