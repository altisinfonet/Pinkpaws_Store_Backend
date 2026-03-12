-- CreateTable
CREATE TABLE "tbl_giftcards" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "amount" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "balance" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "min_order_value" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "expire_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_giftcards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_giftcard_transactions" (
    "id" BIGSERIAL NOT NULL,
    "card_id" BIGINT NOT NULL,
    "order_id" BIGINT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "current_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "remarks" TEXT,
    "currency" TEXT,
    "user_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_giftcard_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_giftcards_code_key" ON "tbl_giftcards"("code");

-- CreateIndex
CREATE INDEX "tbl_giftcards_code_amount_idx" ON "tbl_giftcards"("code", "amount");

-- CreateIndex
CREATE INDEX "tbl_giftcard_transactions_card_id_order_id_current_amount_u_idx" ON "tbl_giftcard_transactions"("card_id", "order_id", "current_amount", "user_id");

-- AddForeignKey
ALTER TABLE "tbl_giftcard_transactions" ADD CONSTRAINT "tbl_giftcard_transactions_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "tbl_giftcards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_giftcard_transactions" ADD CONSTRAINT "tbl_giftcard_transactions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "tbl_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_giftcard_transactions" ADD CONSTRAINT "tbl_giftcard_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
