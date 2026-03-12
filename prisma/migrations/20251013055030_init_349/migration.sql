-- CreateTable
CREATE TABLE "tbl_location_and_city" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "not_location" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_location_and_city_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_location_and_city_id_idx" ON "tbl_location_and_city"("id");
