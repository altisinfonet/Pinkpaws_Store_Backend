-- CreateTable
CREATE TABLE "tbl_store_locations" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "address_1" TEXT NOT NULL,
    "address_2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT,
    "zip_code" TEXT,
    "country" TEXT NOT NULL,
    "latitude" TEXT,
    "longitude" TEXT,
    "phone_no" TEXT,
    "email" TEXT,

    CONSTRAINT "tbl_store_locations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_store_locations_slug_key" ON "tbl_store_locations"("slug");

-- CreateIndex
CREATE INDEX "tbl_store_locations_id_idx" ON "tbl_store_locations"("id");
