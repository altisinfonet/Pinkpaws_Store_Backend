-- AlterTable
CREATE SEQUENCE tbl_faqs_rank_seq;
ALTER TABLE "tbl_faqs" ALTER COLUMN "rank" SET DEFAULT nextval('tbl_faqs_rank_seq');
ALTER SEQUENCE tbl_faqs_rank_seq OWNED BY "tbl_faqs"."rank";
