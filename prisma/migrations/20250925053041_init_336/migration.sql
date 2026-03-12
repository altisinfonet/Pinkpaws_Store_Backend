/*
  Warnings:

  - The values [PRUDUCT] on the enum `CouponTarget` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CouponTarget_new" AS ENUM ('PRODUCT', 'CATEGORY', 'BRAND');
ALTER TABLE "tbl_coupon_rule" ALTER COLUMN "target_type" TYPE "CouponTarget_new" USING ("target_type"::text::"CouponTarget_new");
ALTER TYPE "CouponTarget" RENAME TO "CouponTarget_old";
ALTER TYPE "CouponTarget_new" RENAME TO "CouponTarget";
DROP TYPE "CouponTarget_old";
COMMIT;
