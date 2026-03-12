-- CreateTable
CREATE TABLE "tbl_user_reviews" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "item_rating" INTEGER NOT NULL,
    "description" TEXT,

    CONSTRAINT "tbl_user_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_user_review_images" (
    "id" BIGSERIAL NOT NULL,
    "date_created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_created_gmt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_modified" TIMESTAMP(3) NOT NULL,
    "date_modified_gmt" TIMESTAMP(3) NOT NULL,
    "src" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "alt" TEXT,
    "user_review_id" BIGINT NOT NULL,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_user_review_images_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_user_reviews" ADD CONSTRAINT "tbl_user_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_user_review_images" ADD CONSTRAINT "tbl_user_review_images_user_review_id_fkey" FOREIGN KEY ("user_review_id") REFERENCES "tbl_user_reviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
