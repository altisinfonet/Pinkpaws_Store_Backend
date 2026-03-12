-- CreateTable
CREATE TABLE "tbl_gsts" (
    "id" BIGSERIAL NOT NULL,
    "hsn_no" INTEGER NOT NULL,
    "gst_percentage" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_gsts_pkey" PRIMARY KEY ("id")
);
