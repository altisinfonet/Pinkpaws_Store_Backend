-- AlterTable
ALTER TABLE "tbl_nofity_mes" ADD COLUMN     "phone_no" TEXT,
ADD COLUMN     "user_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_nofity_mes" ADD CONSTRAINT "tbl_nofity_mes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
