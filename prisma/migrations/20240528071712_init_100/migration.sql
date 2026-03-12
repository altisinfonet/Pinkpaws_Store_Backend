-- AlterTable
ALTER TABLE "tbl_blogs" ADD COLUMN     "status_id" BIGINT NOT NULL DEFAULT 1;

-- AddForeignKey
ALTER TABLE "tbl_blogs" ADD CONSTRAINT "tbl_blogs_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
