-- CreateTable
CREATE TABLE "tbl_best_sellings" (
    "id" BIGSERIAL NOT NULL,
    "product_id" BIGINT NOT NULL,
    "rank" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_best_sellings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_best_sellings_product_id_key" ON "tbl_best_sellings"("product_id");

-- CreateIndex
CREATE INDEX "tbl_best_sellings_id_product_id_idx" ON "tbl_best_sellings"("id", "product_id");

-- AddForeignKey
ALTER TABLE "tbl_best_sellings" ADD CONSTRAINT "tbl_best_sellings_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
