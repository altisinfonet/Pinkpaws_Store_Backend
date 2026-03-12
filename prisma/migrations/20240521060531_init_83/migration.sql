-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'ACTIVATED', 'DEACTIVATED');

-- AlterTable
ALTER TABLE "tbl_user_reviews" ADD COLUMN     "review_status" "ReviewStatus" NOT NULL DEFAULT 'PENDING';
