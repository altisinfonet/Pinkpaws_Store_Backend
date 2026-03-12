-- CreateTable
CREATE TABLE "tbl_home_page_section" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "category_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_home_page_section_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_home_page_section_category_id_key" ON "tbl_home_page_section"("category_id");

-- AddForeignKey
ALTER TABLE "tbl_home_page_section" ADD CONSTRAINT "tbl_home_page_section_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tbl_product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
