-- AlterTable
ALTER TABLE "tbl_coupon_general" ADD COLUMN     "cashback_to_wallet" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "tbl_giftcards" ADD COLUMN     "assisgn_user" TEXT,
ADD COLUMN     "user_id" BIGINT;

-- AddForeignKey
ALTER TABLE "tbl_giftcards" ADD CONSTRAINT "tbl_giftcards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
