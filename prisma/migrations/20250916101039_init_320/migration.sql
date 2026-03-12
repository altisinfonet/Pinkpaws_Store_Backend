-- CreateTable
CREATE TABLE "tbl_category_brand_rankings" (
    "id" BIGSERIAL NOT NULL,
    "category_id" BIGINT,
    "brand_term_id" BIGINT,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "tbl_category_brand_rankings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_category_brand_rankings_category_id_brand_term_id_key" ON "tbl_category_brand_rankings"("category_id", "brand_term_id");

-- AddForeignKey
ALTER TABLE "tbl_category_brand_rankings" ADD CONSTRAINT "tbl_category_brand_rankings_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_category_brand_rankings" ADD CONSTRAINT "tbl_category_brand_rankings_brand_term_id_fkey" FOREIGN KEY ("brand_term_id") REFERENCES "tbl_product_attribute_terms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
