-- CreateTable
CREATE TABLE "GiftAmount" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tansaction_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GiftAmount_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "GiftAmount" ADD CONSTRAINT "GiftAmount_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
