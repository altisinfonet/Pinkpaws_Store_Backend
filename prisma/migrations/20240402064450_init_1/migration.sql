-- CreateEnum
CREATE TYPE "CategoryDisplay" AS ENUM ('default', 'products', 'subcategories', 'both');

-- CreateTable
CREATE TABLE "tbl_products" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(150) NOT NULL,
    "permalink" VARCHAR(255),
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "type_id" BIGINT,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "featured" BOOLEAN DEFAULT false,
    "catalog_visibility_id" BIGINT,
    "description" TEXT NOT NULL,
    "short_description" TEXT NOT NULL,
    "sku" TEXT,
    "price" TEXT NOT NULL,
    "regular_price" TEXT NOT NULL,
    "sale_price" TEXT,
    "date_on_sale_from" TIMESTAMP(3),
    "date_on_sale_from_gmt" TIMESTAMP(3),
    "date_on_sale_to" TIMESTAMP(3),
    "date_on_sale_to_gmt" TIMESTAMP(3),
    "price_html" TEXT,
    "on_sale" BOOLEAN,
    "purchasable" BOOLEAN,
    "total_sales" INTEGER,
    "virtual" BOOLEAN NOT NULL DEFAULT false,
    "downloadable" BOOLEAN NOT NULL DEFAULT false,
    "download_limit" INTEGER NOT NULL DEFAULT -1,
    "download_expiry" INTEGER NOT NULL DEFAULT -1,
    "external_url" TEXT,
    "button_text" TEXT,
    "tax_status" TEXT,
    "tax_class" TEXT,
    "manage_stock" BOOLEAN NOT NULL DEFAULT false,
    "stock_quantity" INTEGER,
    "stock_status_id" BIGINT,
    "backorder_id" BIGINT,
    "backorders_allowed" BOOLEAN NOT NULL DEFAULT false,
    "backordered" BOOLEAN NOT NULL DEFAULT false,
    "sold_individually" BOOLEAN NOT NULL DEFAULT false,
    "weight" TEXT,
    "shipping_required" BOOLEAN NOT NULL DEFAULT false,
    "shipping_taxable" BOOLEAN NOT NULL DEFAULT false,
    "shipping_class_id" BIGINT,
    "reviews_allowed" BOOLEAN NOT NULL DEFAULT true,
    "average_rating" TEXT,
    "rating_count" INTEGER,
    "parent" BIGINT,
    "purchase_note" TEXT,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,
    "menu_order" INTEGER,

    CONSTRAINT "tbl_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_types" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_status" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_catalog_visibilities" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_product_catalog_visibilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_stock_status" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_product_stock_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_backorders" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_product_backorders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_categories" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "parent" BIGINT,
    "description" TEXT,
    "display" "CategoryDisplay" NOT NULL DEFAULT 'default',
    "show_home_page" BOOLEAN DEFAULT false,
    "image" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "count" INTEGER NOT NULL DEFAULT 0,
    "parent_one" BIGINT,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_downloads" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "file" TEXT NOT NULL,
    "product_id" BIGINT NOT NULL,
    "productVariationId" BIGINT,

    CONSTRAINT "tbl_product_downloads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_tags" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "count" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_images" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "src" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "alt" TEXT,
    "product_id" BIGINT NOT NULL,
    "main_image" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_attributes" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" TEXT,
    "order_by" TEXT,
    "has_archives" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER,
    "visible" BOOLEAN NOT NULL DEFAULT false,
    "variation" BOOLEAN NOT NULL DEFAULT false,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_attributes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_attribute_terms" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "menu_order" INTEGER,
    "count" INTEGER DEFAULT 0,
    "product_attribute_id" BIGINT NOT NULL,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "show_home_page" BOOLEAN DEFAULT false,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_attribute_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_to_product_terms" (
    "id" BIGSERIAL NOT NULL,
    "product_id" BIGINT NOT NULL,
    "attribute_id" BIGINT NOT NULL,
    "term_id" BIGINT NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_to_product_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_default_attributes" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_product_default_attributes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_meta_datas" (
    "pink_id" BIGINT NOT NULL,
    "id" BIGSERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "product_id" BIGINT NOT NULL,
    "productVariationId" BIGINT,

    CONSTRAINT "tbl_product_meta_datas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_dimensions" (
    "id" BIGSERIAL NOT NULL,
    "length" TEXT NOT NULL,
    "width" TEXT NOT NULL,
    "height" TEXT NOT NULL,
    "product_id" BIGINT NOT NULL,
    "productVariationId" BIGINT,

    CONSTRAINT "tbl_product_dimensions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_shipping_classes" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "count" INTEGER,

    CONSTRAINT "tbl_product_shipping_classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_variations" (
    "pink_id" BIGINT NOT NULL,
    "id" BIGSERIAL NOT NULL,
    "permalink" VARCHAR(255),
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "type_id" BIGINT,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "featured" BOOLEAN DEFAULT false,
    "description" TEXT,
    "sku" TEXT,
    "price" TEXT NOT NULL,
    "regular_price" TEXT NOT NULL,
    "sale_price" TEXT,
    "date_on_sale_from" TIMESTAMP(3),
    "date_on_sale_from_gmt" TIMESTAMP(3),
    "date_on_sale_to" TIMESTAMP(3),
    "date_on_sale_to_gmt" TIMESTAMP(3),
    "price_html" TEXT,
    "on_sale" BOOLEAN,
    "purchasable" BOOLEAN,
    "total_sales" INTEGER,
    "virtual" BOOLEAN NOT NULL DEFAULT false,
    "downloadable" BOOLEAN NOT NULL DEFAULT false,
    "download_limit" INTEGER NOT NULL DEFAULT -1,
    "download_expiry" INTEGER NOT NULL DEFAULT -1,
    "external_url" TEXT,
    "button_text" TEXT,
    "tax_status" TEXT,
    "tax_class" TEXT,
    "manage_stock" BOOLEAN NOT NULL DEFAULT false,
    "stock_quantity" INTEGER,
    "stock_status_id" BIGINT,
    "backorder_id" BIGINT,
    "backorders_allowed" BOOLEAN NOT NULL DEFAULT false,
    "backordered" BOOLEAN NOT NULL DEFAULT false,
    "sold_individually" BOOLEAN NOT NULL DEFAULT false,
    "weight" TEXT,
    "shipping_required" BOOLEAN NOT NULL DEFAULT false,
    "shipping_taxable" BOOLEAN NOT NULL DEFAULT false,
    "shipping_class_id" BIGINT,
    "reviews_allowed" BOOLEAN NOT NULL DEFAULT true,
    "average_rating" TEXT,
    "rating_count" INTEGER,
    "parent_one" BIGINT,
    "purchase_note" TEXT,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,
    "menu_order" INTEGER,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_product_variations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_variation_images" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "src" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "alt" TEXT,
    "product_variation_id" BIGINT NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_variation_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_product_variation_to_product_terms" (
    "id" BIGSERIAL NOT NULL,
    "attribute_variation_id" BIGINT NOT NULL,
    "term_variation_id" BIGINT NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,
    "product_variation_id" BIGINT,

    CONSTRAINT "tbl_product_variation_to_product_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_roles" (
    "id" BIGSERIAL NOT NULL,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "label" TEXT NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_users" (
    "pink_id" BIGINT NOT NULL,
    "id" BIGSERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT,
    "role_id" BIGINT NOT NULL,
    "other_roles" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "display_name" TEXT,
    "nick_name" TEXT,
    "email" TEXT NOT NULL,
    "phone_no" TEXT,
    "avatar_url" TEXT,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_users_billing_addresses" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "meta_data" TEXT NOT NULL,

    CONSTRAINT "tbl_users_billing_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_users_shipping_addresses" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "meta_data" TEXT NOT NULL,

    CONSTRAINT "tbl_users_shipping_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_orders" (
    "pink_id" BIGINT NOT NULL,
    "id" BIGSERIAL NOT NULL,
    "customer_id" BIGINT NOT NULL,
    "migration" BOOLEAN NOT NULL DEFAULT false,
    "order_key" TEXT,

    CONSTRAINT "tbl_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_order_items" (
    "pink_id" BIGINT NOT NULL,
    "order_item_id" BIGSERIAL NOT NULL,
    "order_item_name" VARCHAR(255) NOT NULL,
    "order_item_type" VARCHAR(255) NOT NULL,
    "order_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_order_items_pkey" PRIMARY KEY ("order_item_id")
);

-- CreateTable
CREATE TABLE "tbl_order_product_lookups" (
    "id" BIGSERIAL NOT NULL,
    "order_item_id" BIGINT NOT NULL,
    "product_id" BIGINT,
    "variation_id" BIGINT,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "p_qty" INTEGER NOT NULL,
    "p_net_revenue" TEXT NOT NULL,
    "p_gross_revenue" TEXT NOT NULL,
    "coupon_amount" TEXT NOT NULL,
    "tax_amount" TEXT NOT NULL,
    "shipping_amount" TEXT NOT NULL,
    "shipping_tax_amount" TEXT NOT NULL,
    "item_meta_data" TEXT NOT NULL,

    CONSTRAINT "tbl_order_product_lookups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_order_status" (
    "id" BIGSERIAL NOT NULL,
    "order_id" BIGINT,
    "parent_id" BIGINT,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "num_items_slod" INTEGER NOT NULL,
    "total_sales" TEXT NOT NULL,
    "tax_total" TEXT NOT NULL,
    "shipping_total" TEXT NOT NULL,
    "net_total" TEXT NOT NULL,
    "returning_customer" INTEGER NOT NULL DEFAULT 0,
    "status_id" BIGINT NOT NULL DEFAULT 1,
    "date_paid" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_completed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payment_method" TEXT NOT NULL,
    "payment_method_title" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "customer_ip_address" TEXT NOT NULL,
    "customer_user_agent" TEXT NOT NULL,
    "created_via" TEXT NOT NULL,
    "customer_note" TEXT,
    "cart_hash" TEXT NOT NULL,
    "billing" TEXT NOT NULL,
    "shipping" TEXT NOT NULL,
    "currency" TEXT,
    "currency_symbol" TEXT,
    "needs_payment" BOOLEAN NOT NULL DEFAULT false,
    "needs_processing" BOOLEAN NOT NULL DEFAULT false,
    "prices_include_tax" BOOLEAN NOT NULL DEFAULT false,
    "shipping_tax" TEXT,
    "cart_tax" TEXT,
    "total_tax" TEXT,
    "discount_total" TEXT,
    "discount_tax" TEXT,
    "order_status_id" BIGINT,
    "meta_data" TEXT,

    CONSTRAINT "tbl_order_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_order_notes" (
    "id" BIGSERIAL NOT NULL,
    "order_id" BIGINT NOT NULL,
    "note" VARCHAR(255) NOT NULL,
    "user_id" BIGINT NOT NULL,

    CONSTRAINT "tbl_order_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_order_states" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_order_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_pages" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_page_metas" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_page_metas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_home_banners" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "large_image_device" TEXT,
    "medium_image_device" TEXT,
    "small_image_device" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_home_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_best_seller_banners" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "large_image_device" TEXT,
    "medium_image_device" TEXT,
    "small_image_device" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_best_seller_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_diff_leases" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "title" TEXT NOT NULL,
    "sub_title" TEXT NOT NULL,
    "description" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_diff_leases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_feature_sections" (
    "id" BIGSERIAL NOT NULL,
    "page_id" BIGINT NOT NULL,
    "title" TEXT NOT NULL,
    "sub_title" TEXT NOT NULL,
    "description" TEXT,
    "status_id" BIGINT NOT NULL DEFAULT 1,

    CONSTRAINT "tbl_feature_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_meta_datas" (
    "id" BIGSERIAL NOT NULL,
    "table_id" TEXT NOT NULL,
    "table_name" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT,

    CONSTRAINT "tbl_meta_datas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ProductToProductCategory" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "_ProductToProductTags" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "_ProductToProductAttribute" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "_ProductAttributeToProductVariation" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "_DiffLeaseToProductCategory" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "_FeatureSectionToProduct" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_products_slug_key" ON "tbl_products"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_products_type_id_key" ON "tbl_products"("type_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_products_shipping_class_id_key" ON "tbl_products"("shipping_class_id");

-- CreateIndex
CREATE INDEX "tbl_products_id_sku_idx" ON "tbl_products"("id", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_products_id_key" ON "tbl_products"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_categories_slug_key" ON "tbl_product_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_tags_slug_key" ON "tbl_product_tags"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_attributes_slug_key" ON "tbl_product_attributes"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_attribute_terms_slug_key" ON "tbl_product_attribute_terms"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_shipping_classes_slug_key" ON "tbl_product_shipping_classes"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_pink_id_key" ON "tbl_product_variations"("pink_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_type_id_key" ON "tbl_product_variations"("type_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_shipping_class_id_key" ON "tbl_product_variations"("shipping_class_id");

-- CreateIndex
CREATE INDEX "tbl_product_variations_id_sku_idx" ON "tbl_product_variations"("id", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variations_id_key" ON "tbl_product_variations"("id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_product_variation_images_product_variation_id_key" ON "tbl_product_variation_images"("product_variation_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_users_username_key" ON "tbl_users"("username");

-- CreateIndex
CREATE INDEX "tbl_users_email_id_phone_no_idx" ON "tbl_users"("email", "id", "phone_no");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_users_billing_addresses_user_id_key" ON "tbl_users_billing_addresses"("user_id");

-- CreateIndex
CREATE INDEX "tbl_users_billing_addresses_user_id_idx" ON "tbl_users_billing_addresses"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_users_shipping_addresses_user_id_key" ON "tbl_users_shipping_addresses"("user_id");

-- CreateIndex
CREATE INDEX "tbl_users_shipping_addresses_user_id_idx" ON "tbl_users_shipping_addresses"("user_id");

-- CreateIndex
CREATE INDEX "tbl_orders_id_idx" ON "tbl_orders"("id");

-- CreateIndex
CREATE INDEX "tbl_order_items_order_item_id_order_id_idx" ON "tbl_order_items"("order_item_id", "order_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_order_product_lookups_order_item_id_key" ON "tbl_order_product_lookups"("order_item_id");

-- CreateIndex
CREATE INDEX "tbl_order_product_lookups_order_item_id_product_id_variatio_idx" ON "tbl_order_product_lookups"("order_item_id", "product_id", "variation_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_order_status_order_id_key" ON "tbl_order_status"("order_id");

-- CreateIndex
CREATE INDEX "tbl_order_status_order_id_idx" ON "tbl_order_status"("order_id");

-- CreateIndex
CREATE INDEX "tbl_order_notes_order_id_user_id_id_idx" ON "tbl_order_notes"("order_id", "user_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_pages_slug_key" ON "tbl_pages"("slug");

-- CreateIndex
CREATE INDEX "tbl_home_banners_page_id_idx" ON "tbl_home_banners"("page_id");

-- CreateIndex
CREATE INDEX "tbl_meta_datas_id_table_id_idx" ON "tbl_meta_datas"("id", "table_id");

-- CreateIndex
CREATE UNIQUE INDEX "_ProductToProductCategory_AB_unique" ON "_ProductToProductCategory"("A", "B");

-- CreateIndex
CREATE INDEX "_ProductToProductCategory_B_index" ON "_ProductToProductCategory"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_ProductToProductTags_AB_unique" ON "_ProductToProductTags"("A", "B");

-- CreateIndex
CREATE INDEX "_ProductToProductTags_B_index" ON "_ProductToProductTags"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_ProductToProductAttribute_AB_unique" ON "_ProductToProductAttribute"("A", "B");

-- CreateIndex
CREATE INDEX "_ProductToProductAttribute_B_index" ON "_ProductToProductAttribute"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_ProductAttributeToProductVariation_AB_unique" ON "_ProductAttributeToProductVariation"("A", "B");

-- CreateIndex
CREATE INDEX "_ProductAttributeToProductVariation_B_index" ON "_ProductAttributeToProductVariation"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_DiffLeaseToProductCategory_AB_unique" ON "_DiffLeaseToProductCategory"("A", "B");

-- CreateIndex
CREATE INDEX "_DiffLeaseToProductCategory_B_index" ON "_DiffLeaseToProductCategory"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_FeatureSectionToProduct_AB_unique" ON "_FeatureSectionToProduct"("A", "B");

-- CreateIndex
CREATE INDEX "_FeatureSectionToProduct_B_index" ON "_FeatureSectionToProduct"("B");

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "tbl_product_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_catalog_visibility_id_fkey" FOREIGN KEY ("catalog_visibility_id") REFERENCES "tbl_product_catalog_visibilities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_stock_status_id_fkey" FOREIGN KEY ("stock_status_id") REFERENCES "tbl_product_stock_status"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_backorder_id_fkey" FOREIGN KEY ("backorder_id") REFERENCES "tbl_product_backorders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_shipping_class_id_fkey" FOREIGN KEY ("shipping_class_id") REFERENCES "tbl_product_shipping_classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_products" ADD CONSTRAINT "tbl_products_parent_fkey" FOREIGN KEY ("parent") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_categories" ADD CONSTRAINT "tbl_product_categories_parent_fkey" FOREIGN KEY ("parent") REFERENCES "tbl_product_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_categories" ADD CONSTRAINT "tbl_product_categories_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_downloads" ADD CONSTRAINT "tbl_product_downloads_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_downloads" ADD CONSTRAINT "tbl_product_downloads_productVariationId_fkey" FOREIGN KEY ("productVariationId") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_tags" ADD CONSTRAINT "tbl_product_tags_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_images" ADD CONSTRAINT "tbl_product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_attributes" ADD CONSTRAINT "tbl_product_attributes_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_attribute_terms" ADD CONSTRAINT "tbl_product_attribute_terms_product_attribute_id_fkey" FOREIGN KEY ("product_attribute_id") REFERENCES "tbl_product_attributes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_attribute_terms" ADD CONSTRAINT "tbl_product_attribute_terms_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_to_product_terms" ADD CONSTRAINT "tbl_product_to_product_terms_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_to_product_terms" ADD CONSTRAINT "tbl_product_to_product_terms_attribute_id_fkey" FOREIGN KEY ("attribute_id") REFERENCES "tbl_product_attributes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_to_product_terms" ADD CONSTRAINT "tbl_product_to_product_terms_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "tbl_product_attribute_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_default_attributes" ADD CONSTRAINT "tbl_product_default_attributes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_meta_datas" ADD CONSTRAINT "tbl_product_meta_datas_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_meta_datas" ADD CONSTRAINT "tbl_product_meta_datas_productVariationId_fkey" FOREIGN KEY ("productVariationId") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_dimensions" ADD CONSTRAINT "tbl_product_dimensions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_dimensions" ADD CONSTRAINT "tbl_product_dimensions_productVariationId_fkey" FOREIGN KEY ("productVariationId") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "tbl_product_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_stock_status_id_fkey" FOREIGN KEY ("stock_status_id") REFERENCES "tbl_product_stock_status"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_backorder_id_fkey" FOREIGN KEY ("backorder_id") REFERENCES "tbl_product_backorders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_shipping_class_id_fkey" FOREIGN KEY ("shipping_class_id") REFERENCES "tbl_product_shipping_classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variations" ADD CONSTRAINT "tbl_product_variations_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variation_images" ADD CONSTRAINT "tbl_product_variation_images_product_variation_id_fkey" FOREIGN KEY ("product_variation_id") REFERENCES "tbl_product_variations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variation_to_product_terms" ADD CONSTRAINT "tbl_product_variation_to_product_terms_attribute_variation_fkey" FOREIGN KEY ("attribute_variation_id") REFERENCES "tbl_product_attributes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variation_to_product_terms" ADD CONSTRAINT "tbl_product_variation_to_product_terms_term_variation_id_fkey" FOREIGN KEY ("term_variation_id") REFERENCES "tbl_product_attribute_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_product_variation_to_product_terms" ADD CONSTRAINT "tbl_product_variation_to_product_terms_product_variation_i_fkey" FOREIGN KEY ("product_variation_id") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_users" ADD CONSTRAINT "tbl_users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "tbl_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_users" ADD CONSTRAINT "tbl_users_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_users_billing_addresses" ADD CONSTRAINT "tbl_users_billing_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_users_shipping_addresses" ADD CONSTRAINT "tbl_users_shipping_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_orders" ADD CONSTRAINT "tbl_orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_items" ADD CONSTRAINT "tbl_order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_product_lookups" ADD CONSTRAINT "tbl_order_product_lookups_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "tbl_order_items"("order_item_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_product_lookups" ADD CONSTRAINT "tbl_order_product_lookups_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "tbl_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_product_lookups" ADD CONSTRAINT "tbl_order_product_lookups_variation_id_fkey" FOREIGN KEY ("variation_id") REFERENCES "tbl_product_variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_status" ADD CONSTRAINT "tbl_order_status_order_status_id_fkey" FOREIGN KEY ("order_status_id") REFERENCES "tbl_order_states"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_notes" ADD CONSTRAINT "tbl_order_notes_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_order_notes" ADD CONSTRAINT "tbl_order_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_pages" ADD CONSTRAINT "tbl_pages_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_page_metas" ADD CONSTRAINT "tbl_page_metas_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_page_metas" ADD CONSTRAINT "tbl_page_metas_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_home_banners" ADD CONSTRAINT "tbl_home_banners_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_home_banners" ADD CONSTRAINT "tbl_home_banners_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_best_seller_banners" ADD CONSTRAINT "tbl_best_seller_banners_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_best_seller_banners" ADD CONSTRAINT "tbl_best_seller_banners_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_diff_leases" ADD CONSTRAINT "tbl_diff_leases_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_diff_leases" ADD CONSTRAINT "tbl_diff_leases_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_feature_sections" ADD CONSTRAINT "tbl_feature_sections_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "tbl_pages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_feature_sections" ADD CONSTRAINT "tbl_feature_sections_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToProductCategory" ADD CONSTRAINT "_ProductToProductCategory_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToProductCategory" ADD CONSTRAINT "_ProductToProductCategory_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_product_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToProductTags" ADD CONSTRAINT "_ProductToProductTags_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToProductTags" ADD CONSTRAINT "_ProductToProductTags_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_product_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToProductAttribute" ADD CONSTRAINT "_ProductToProductAttribute_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToProductAttribute" ADD CONSTRAINT "_ProductToProductAttribute_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_product_attributes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductAttributeToProductVariation" ADD CONSTRAINT "_ProductAttributeToProductVariation_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_product_attributes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductAttributeToProductVariation" ADD CONSTRAINT "_ProductAttributeToProductVariation_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_product_variations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiffLeaseToProductCategory" ADD CONSTRAINT "_DiffLeaseToProductCategory_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_diff_leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiffLeaseToProductCategory" ADD CONSTRAINT "_DiffLeaseToProductCategory_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_product_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeatureSectionToProduct" ADD CONSTRAINT "_FeatureSectionToProduct_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_feature_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeatureSectionToProduct" ADD CONSTRAINT "_FeatureSectionToProduct_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
