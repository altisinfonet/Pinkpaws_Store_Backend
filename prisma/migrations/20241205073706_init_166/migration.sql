-- AlterTable
CREATE SEQUENCE tbl_faq_module_rank_seq;
ALTER TABLE "tbl_faq_module" ADD COLUMN     "status_id" BIGINT NOT NULL DEFAULT 1,
ALTER COLUMN "rank" SET DEFAULT nextval('tbl_faq_module_rank_seq');
ALTER SEQUENCE tbl_faq_module_rank_seq OWNED BY "tbl_faq_module"."rank";

-- AddForeignKey
ALTER TABLE "tbl_faq_module" ADD CONSTRAINT "tbl_faq_module_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
