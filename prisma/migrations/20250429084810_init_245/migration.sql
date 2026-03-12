-- CreateTable
CREATE TABLE "tbl_app_reviews" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "review" TEXT,
    "review_given" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_app_reviews_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_app_reviews" ADD CONSTRAINT "tbl_app_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
