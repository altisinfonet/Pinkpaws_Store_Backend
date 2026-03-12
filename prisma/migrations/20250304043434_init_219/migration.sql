-- CreateTable
CREATE TABLE "tbl_non_delivery_pincode" (
    "id" BIGSERIAL NOT NULL,
    "pincode" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_non_delivery_pincode_pkey" PRIMARY KEY ("id")
);
