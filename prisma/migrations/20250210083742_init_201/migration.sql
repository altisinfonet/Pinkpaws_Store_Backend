-- CreateTable
CREATE TABLE "tbl_temp_product_genesys" (
    "id" BIGSERIAL NOT NULL,
    "request" TEXT NOT NULL,
    "event_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_temp_product_genesys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_temp_product_genesys_id_key" ON "tbl_temp_product_genesys"("id");
