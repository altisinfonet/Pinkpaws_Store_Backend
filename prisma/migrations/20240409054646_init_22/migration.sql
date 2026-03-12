-- CreateTable
CREATE TABLE "tbl_new_arrivals" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,
    "ranking" INTEGER NOT NULL,

    CONSTRAINT "tbl_new_arrivals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_best_sellings" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,
    "ranking" INTEGER NOT NULL,

    CONSTRAINT "tbl_best_sellings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_new_arrivals_id_idx" ON "tbl_new_arrivals"("id");

-- CreateIndex
CREATE INDEX "tbl_best_sellings_id_idx" ON "tbl_best_sellings"("id");

-- AddForeignKey
ALTER TABLE "tbl_new_arrivals" ADD CONSTRAINT "tbl_new_arrivals_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_new_arrivals" ADD CONSTRAINT "tbl_new_arrivals_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_best_sellings" ADD CONSTRAINT "tbl_best_sellings_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_best_sellings" ADD CONSTRAINT "tbl_best_sellings_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
