-- CreateTable
CREATE TABLE "tbl_new_arrivals" (
    "id" BIGSERIAL NOT NULL,
    "product_id" BIGINT NOT NULL,
    "rank" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_new_arrivals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_new_arrivals_product_id_key" ON "tbl_new_arrivals"("product_id");

-- CreateIndex
CREATE INDEX "tbl_new_arrivals_id_product_id_idx" ON "tbl_new_arrivals"("id", "product_id");

-- AddForeignKey
ALTER TABLE "tbl_new_arrivals" ADD CONSTRAINT "tbl_new_arrivals_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
