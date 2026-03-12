-- CreateTable
CREATE TABLE "tbl_giftcard_wallet" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "amount" DECIMAL(8,2) NOT NULL DEFAULT 0,

    CONSTRAINT "tbl_giftcard_wallet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_giftcard_wallet_user_id_key" ON "tbl_giftcard_wallet"("user_id");

-- CreateIndex
CREATE INDEX "tbl_giftcard_wallet_id_idx" ON "tbl_giftcard_wallet"("id");

-- AddForeignKey
ALTER TABLE "tbl_giftcard_wallet" ADD CONSTRAINT "tbl_giftcard_wallet_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
