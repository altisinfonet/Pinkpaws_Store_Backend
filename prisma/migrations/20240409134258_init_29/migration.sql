-- CreateEnum
CREATE TYPE "CouponSchema" AS ENUM ('parsentage', 'fixed');

-- CreateTable
CREATE TABLE "tbl_coupons" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "descriptions" TEXT,

    CONSTRAINT "tbl_coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_data" (
    "id" BIGSERIAL NOT NULL,
    "coupon_id" BIGINT NOT NULL,
    "general_id" BIGINT NOT NULL,
    "usage_res_id" BIGINT NOT NULL,
    "usage_limit_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_coupon_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_general" (
    "id" BIGSERIAL NOT NULL,
    "type" "CouponSchema" NOT NULL,
    "amount" TEXT NOT NULL,
    "ex_date" TIMESTAMP(3) NOT NULL,
    "ex_date_gmt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_coupon_general_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_limits" (
    "id" BIGSERIAL NOT NULL,
    "per_coupon" INTEGER NOT NULL,
    "per_user" INTEGER NOT NULL,

    CONSTRAINT "tbl_coupon_usage_limits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_restictions" (
    "id" BIGSERIAL NOT NULL,
    "min_spend" TEXT NOT NULL,
    "max_spend" TEXT NOT NULL,
    "individual" BOOLEAN NOT NULL DEFAULT false,
    "sale_items" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_coupon_usage_restictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_restictions_with_products" (
    "id" BIGSERIAL NOT NULL,
    "res_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_coupon_usage_restictions_with_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_restictions_without_products" (
    "id" BIGSERIAL NOT NULL,
    "res_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_coupon_usage_restictions_without_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_restictions_with_categories" (
    "id" BIGSERIAL NOT NULL,
    "res_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_coupon_usage_restictions_with_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_restictions_without_categories" (
    "id" BIGSERIAL NOT NULL,
    "res_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_coupon_usage_restictions_without_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_usage_restictions_with_emails" (
    "id" BIGSERIAL NOT NULL,
    "res_id" BIGINT NOT NULL,
    "email" TEXT NOT NULL,

    CONSTRAINT "tbl_coupon_usage_restictions_with_emails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_coupon_user_usages" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "coupon_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_coupon_user_usages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupons_code_key" ON "tbl_coupons"("code");

-- CreateIndex
CREATE INDEX "tbl_coupons_id_code_idx" ON "tbl_coupons"("id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_data_coupon_id_key" ON "tbl_coupon_data"("coupon_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_data_general_id_key" ON "tbl_coupon_data"("general_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_data_usage_res_id_key" ON "tbl_coupon_data"("usage_res_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_data_usage_limit_id_key" ON "tbl_coupon_data"("usage_limit_id");

-- CreateIndex
CREATE INDEX "tbl_coupon_data_id_idx" ON "tbl_coupon_data"("id");

-- CreateIndex
CREATE INDEX "tbl_coupon_general_id_idx" ON "tbl_coupon_general"("id");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_limits_id_idx" ON "tbl_coupon_usage_limits"("id");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_restictions_id_idx" ON "tbl_coupon_usage_restictions"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_with_products_product_id_key" ON "tbl_coupon_usage_restictions_with_products"("product_id");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_restictions_with_products_id_idx" ON "tbl_coupon_usage_restictions_with_products"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_without_products_product_id_key" ON "tbl_coupon_usage_restictions_without_products"("product_id");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_restictions_without_products_id_idx" ON "tbl_coupon_usage_restictions_without_products"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_with_categories_product_id_key" ON "tbl_coupon_usage_restictions_with_categories"("product_id");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_restictions_with_categories_id_idx" ON "tbl_coupon_usage_restictions_with_categories"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_without_categories_product_id_key" ON "tbl_coupon_usage_restictions_without_categories"("product_id");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_restictions_without_categories_id_idx" ON "tbl_coupon_usage_restictions_without_categories"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_coupon_usage_restictions_with_emails_email_key" ON "tbl_coupon_usage_restictions_with_emails"("email");

-- CreateIndex
CREATE INDEX "tbl_coupon_usage_restictions_with_emails_id_idx" ON "tbl_coupon_usage_restictions_with_emails"("id");

-- CreateIndex
CREATE INDEX "tbl_coupon_user_usages_id_idx" ON "tbl_coupon_user_usages"("id");

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_coupons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_general_id_fkey" FOREIGN KEY ("general_id") REFERENCES "tbl_coupon_general"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_usage_res_id_fkey" FOREIGN KEY ("usage_res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_data" ADD CONSTRAINT "tbl_coupon_data_usage_limit_id_fkey" FOREIGN KEY ("usage_limit_id") REFERENCES "tbl_coupon_usage_limits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_products_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_products_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_products" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_categories_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_categories_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_categories_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_without_categories" ADD CONSTRAINT "tbl_coupon_usage_restictions_without_categories_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_usage_restictions_with_emails" ADD CONSTRAINT "tbl_coupon_usage_restictions_with_emails_res_id_fkey" FOREIGN KEY ("res_id") REFERENCES "tbl_coupon_usage_restictions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_user_usages" ADD CONSTRAINT "tbl_coupon_user_usages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_coupon_user_usages" ADD CONSTRAINT "tbl_coupon_user_usages_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "tbl_coupons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
