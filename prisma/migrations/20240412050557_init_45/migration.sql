-- DropForeignKey
ALTER TABLE "tbl_coupon_data" DROP CONSTRAINT "tbl_coupon_data_usage_limit_id_fkey";

-- DropForeignKey
ALTER TABLE "tbl_coupon_data" DROP CONSTRAINT "tbl_coupon_data_usage_res_id_fkey";

-- AlterTable
ALTER TABLE "tbl_coupon_data" ALTER COLUMN "usage_res_id" DROP NOT NULL,
ALTER COLUMN "usage_limit_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_usage_res_id_fkey" FOREIGN KEY ("usage_res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_usage_limit_id_fkey" FOREIGN KEY ("usage_limit_id") REFERENCES "tbl_coupon_usage_limits"("id") ON DELETE SET NULL ON UPDATE CASCADE;
