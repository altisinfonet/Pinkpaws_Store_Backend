-- CreateTable
CREATE TABLE "tbl_user_tokens" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT,
    "token" TEXT NOT NULL,
    "ex_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_user_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_user_tokens_user_id_key" ON "tbl_user_tokens"("user_id");

-- AddForeignKey
ALTER TABLE "tbl_user_tokens" ADD CONSTRAINT "tbl_user_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
