-- CreateTable
CREATE TABLE "tbl_show_home_page_category" (
    "id" BIGSERIAL NOT NULL,
    "category_id" BIGINT NOT NULL,
    "rank" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_show_home_page_category_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_show_home_page_category" ADD CONSTRAINT "tbl_show_home_page_category_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
