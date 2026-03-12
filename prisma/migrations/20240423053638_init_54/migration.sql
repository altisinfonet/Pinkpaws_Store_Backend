-- CreateTable
CREATE TABLE "tbl_cart_item_holding" (
    "id" BIGSERIAL NOT NULL,
    "items" TEXT NOT NULL,
    "user_id" BIGINT,

    CONSTRAINT "tbl_cart_item_holding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_cart_item_holding_user_id_key" ON "tbl_cart_item_holding"("user_id");

-- CreateIndex
CREATE INDEX "tbl_cart_item_holding_id_idx" ON "tbl_cart_item_holding"("id");

-- AddForeignKey
ALTER TABLE "tbl_cart_item_holding" ADD CONSTRAINT "tbl_cart_item_holding_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
