-- CreateEnum
CREATE TYPE "CouponTarget" AS ENUM ('PRUDUCT', 'CATEGORY', 'BRAND');

-- CreateTable
CREATE TABLE "tbl_coupon" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "descriptions" TEXT,
    "type" "CouponSchema" NOT NULL,
    "amount" TEXT NOT NULL,
    "min_order_value" DECIMAL(10,2) DEFAULT 0,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expire_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_rule" (
    "id" BIGSERIAL NOT NULL,
    "coupon_id" BIGINT NOT NULL,
    "target_ids" JSONB,
    "target_type" "CouponTarget" NOT NULL,

    CONSTRAINT "tbl_coupon_rule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_code_key" ON "tbl_coupon"("code");

-- CreateIndex
CREATE INDEX "tbl_coupon_id_code_idx" ON "tbl_coupon"("id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_rule_coupon_id_target_type_key" ON "tbl_coupon_rule"("coupon_id", "target_type");

-- AddForeignKey
ALTER TABLE "tbl_coupon" ADD CONSTRAINT "tbl_coupon_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_activity_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_rule" ADD CONSTRAINT "tbl_coupon_rule_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_coupon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
