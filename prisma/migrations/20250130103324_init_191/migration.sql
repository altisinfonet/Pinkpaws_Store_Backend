-- CreateTable
CREATE TABLE "UserDataRequest" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "user_email" TEXT NOT NULL,
    "status_id" BIGINT NOT NULL DEFAULT 4,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserDataRequest_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "UserDataRequest" ADD CONSTRAINT "UserDataRequest_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDataRequest" ADD CONSTRAINT "UserDataRequest_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
