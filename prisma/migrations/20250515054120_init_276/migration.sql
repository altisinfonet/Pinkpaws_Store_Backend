-- CreateTable
CREATE TABLE "tbl_archived_wallet_transactions" (
    "pink_id" BIGINT,
    "id" BIGSERIAL NOT NULL,
    "order_id" TEXT,
    "payment_id" TEXT,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "remarks" TEXT,
    "order_wallet_id" BIGINT,
    "transaction_type" "TransactionType" NOT NULL,
    "current_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT,
    "payment_method" TEXT,
    "transaction_id" TEXT,
    "user_id" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_archived_wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_archived_wallet_transactions_pink_id_key" ON "tbl_archived_wallet_transactions"("pink_id");

-- CreateIndex
CREATE INDEX "tbl_archived_wallet_transactions_id_idx" ON "tbl_archived_wallet_transactions"("id");
