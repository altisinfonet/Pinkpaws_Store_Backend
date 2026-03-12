-- AlterTable
ALTER TABLE "tbl_home_banners" ADD COLUMN     "page_id" BIGINT NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "tbl_home_banners_page_id_idx" ON "tbl_home_banners"("page_id");

-- AddForeignKey
ALTER TABLE "tbl_home_banners" ADD CONSTRAINT "tbl_home_banners_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
