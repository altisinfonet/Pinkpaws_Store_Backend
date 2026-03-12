-- CreateTable
CREATE TABLE "tbl_store_addresses" (
    "id" BIGSERIAL NOT NULL,
    "address_line_one" TEXT,
    "address_line_two" TEXT,
    "city" TEXT,
    "country" TEXT,
    "state" TEXT,
    "post_code" TEXT,

    CONSTRAINT "tbl_store_addresses_pkey" PRIMARY KEY ("id")
);
