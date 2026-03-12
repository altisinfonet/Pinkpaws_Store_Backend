-- AlterTable
ALTER TABLE "tbl_reset_password" ADD COLUMN     "expired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
