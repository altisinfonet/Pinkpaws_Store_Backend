-- DropForeignKey
ALTER TABLE "tbl_pages" DROP CONSTRAINT "tbl_pages_status_id_fkey";

-- AddForeignKey
ALTER TABLE "tbl_pages" ADD CONSTRAINT "tbl_pages_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_activity_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
