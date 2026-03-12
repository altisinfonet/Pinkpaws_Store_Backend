-- AlterTable
ALTER TABLE "tbl_order_status" ALTER COLUMN "tax_total" DROP NOT NULL,
ALTER COLUMN "transaction_id" DROP NOT NULL,
ALTER COLUMN "customer_ip_address" DROP NOT NULL,
ALTER COLUMN "customer_user_agent" DROP NOT NULL,
ALTER COLUMN "created_via" DROP NOT NULL,
ALTER COLUMN "cart_hash" DROP NOT NULL;

-- CreateTable
CREATE TABLE "tbl_menu_types" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "tbl_menu_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_menus" (
    "id" BIGSERIAL NOT NULL,
    "menu_type_id" BIGINT NOT NULL,
    "menu_item_id" BIGINT NOT NULL,
    "menu_item_type" TEXT NOT NULL,

    CONSTRAINT "tbl_menus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_custom_menus" (
    "id" BIGSERIAL NOT NULL,
    "link" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "tbl_custom_menus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_menu_types_id_idx" ON "tbl_menu_types"("id");

-- CreateIndex
CREATE INDEX "tbl_menus_id_menu_type_id_menu_item_id_idx" ON "tbl_menus"("id", "menu_type_id", "menu_item_id");

-- CreateIndex
CREATE INDEX "tbl_custom_menus_id_idx" ON "tbl_custom_menus"("id");

-- AddForeignKey
ALTER TABLE "tbl_menus" ADD CONSTRAINT "tbl_menus_menu_type_id_fkey" FOREIGN KEY ("menu_type_id") REFERENCES "tbl_menu_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
