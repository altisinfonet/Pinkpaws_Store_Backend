-- CreateTable
CREATE TABLE "tbl_offers" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "product_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_offers_id_idx" ON "tbl_offers"("id");

-- AddForeignKey
ALTER TABLE "tbl_offers" ADD CONSTRAINT "tbl_offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
