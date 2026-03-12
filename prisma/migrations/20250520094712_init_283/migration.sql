-- CreateTable
CREATE TABLE "tbl_popular_brands" (
    "id" BIGSERIAL NOT NULL,
    "term_id" BIGINT NOT NULL,
    "rank" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_popular_brands_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_popular_brands_id_term_id_idx" ON "tbl_popular_brands"("id", "term_id");

-- AddForeignKey
ALTER TABLE "tbl_popular_brands" ADD CONSTRAINT "tbl_popular_brands_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "tbl_product_attribute_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
