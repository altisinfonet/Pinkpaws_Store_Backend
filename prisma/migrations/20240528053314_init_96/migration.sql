-- CreateEnum
CREATE TYPE "DiscountCondition" AS ENUM ('INLIST', 'NOTINLIST');

-- CreateTable
CREATE TABLE "tbl_woo_discounts" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "enable" BOOLEAN NOT NULL DEFAULT false,
    "ignore_all_rules" BOOLEAN NOT NULL DEFAULT false,
    "discountTypeId" BIGINT NOT NULL,

    CONSTRAINT "tbl_woo_discounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_woo_discount_types" (
    "id" BIGSERIAL NOT NULL,
    "lable" TEXT NOT NULL,

    CONSTRAINT "tbl_woo_discount_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_woo_discount_filters" (
    "id" BIGSERIAL NOT NULL,
    "discountFiltertypeId" BIGINT NOT NULL,
    "condition" "DiscountCondition" NOT NULL,
    "discountId" BIGINT NOT NULL,

    CONSTRAINT "tbl_woo_discount_filters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_woo_discount_filter_types" (
    "id" BIGSERIAL NOT NULL,
    "lable" TEXT NOT NULL,

    CONSTRAINT "tbl_woo_discount_filter_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_woo_discount_filter_metadata" (
    "id" BIGSERIAL NOT NULL,
    "metadata" TEXT NOT NULL,
    "discountFilterID" BIGINT NOT NULL,

    CONSTRAINT "tbl_woo_discount_filter_metadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_woo_discount_ranges" (
    "id" BIGSERIAL NOT NULL,
    "min_q" INTEGER NOT NULL DEFAULT 1,
    "max_q" INTEGER NOT NULL,
    "type" "CouponSchema" NOT NULL,
    "value" INTEGER NOT NULL,
    "label" TEXT,
    "discountId" BIGINT NOT NULL,

    CONSTRAINT "tbl_woo_discount_ranges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_woo_discount_ruleLimits" (
    "id" BIGSERIAL NOT NULL,
    "max_usage" INTEGER NOT NULL,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_to" TIMESTAMP(3),
    "discountId" BIGINT NOT NULL,

    CONSTRAINT "tbl_woo_discount_ruleLimits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_woo_discounts_id_idx" ON "tbl_woo_discounts"("id");

-- CreateIndex
CREATE INDEX "tbl_woo_discount_types_id_idx" ON "tbl_woo_discount_types"("id");

-- CreateIndex
CREATE INDEX "tbl_woo_discount_filters_id_discountId_idx" ON "tbl_woo_discount_filters"("id", "discountId");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_woo_discount_filters_discountFiltertypeId_discountId_key" ON "tbl_woo_discount_filters"("discountFiltertypeId", "discountId");

-- CreateIndex
CREATE INDEX "tbl_woo_discount_filter_types_id_idx" ON "tbl_woo_discount_filter_types"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_woo_discount_filter_metadata_discountFilterID_key" ON "tbl_woo_discount_filter_metadata"("discountFilterID");

-- CreateIndex
CREATE INDEX "tbl_woo_discount_filter_metadata_id_idx" ON "tbl_woo_discount_filter_metadata"("id");

-- CreateIndex
CREATE INDEX "tbl_woo_discount_ranges_id_idx" ON "tbl_woo_discount_ranges"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_woo_discount_ruleLimits_discountId_key" ON "tbl_woo_discount_ruleLimits"("discountId");

-- CreateIndex
CREATE INDEX "tbl_woo_discount_ruleLimits_id_idx" ON "tbl_woo_discount_ruleLimits"("id");

-- AddForeignKey
ALTER TABLE "tbl_woo_discounts" ADD CONSTRAINT "tbl_woo_discounts_discountTypeId_fkey" FOREIGN KEY ("discountTypeId") REFERENCES "tbl_woo_discount_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_woo_discount_filters" ADD CONSTRAINT "tbl_woo_discount_filters_discountFiltertypeId_fkey" FOREIGN KEY ("discountFiltertypeId") REFERENCES "tbl_woo_discount_filter_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_woo_discount_filters" ADD CONSTRAINT "tbl_woo_discount_filters_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "tbl_woo_discounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_woo_discount_filter_metadata" ADD CONSTRAINT "tbl_woo_discount_filter_metadata_discountFilterID_fkey" FOREIGN KEY ("discountFilterID") REFERENCES "tbl_woo_discount_filters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_woo_discount_ranges" ADD CONSTRAINT "tbl_woo_discount_ranges_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "tbl_woo_discounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_woo_discount_ruleLimits" ADD CONSTRAINT "tbl_woo_discount_ruleLimits_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "tbl_woo_discounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
