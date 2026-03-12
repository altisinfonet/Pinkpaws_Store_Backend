-- CreateTable
CREATE TABLE "tbl_wallet_transactions" (
    "id" BIGSERIAL NOT NULL,
    "order_id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_wallet_transactions_id_idx" ON "tbl_wallet_transactions"("id");
