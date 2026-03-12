/*
  Warnings:

  - You are about to drop the `UserDataRequest` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "UserDataRequest" DROP CONSTRAINT "UserDataRequest_status_id_fkey";

-- DropForeignKey
ALTER TABLE "UserDataRequest" DROP CONSTRAINT "UserDataRequest_user_id_fkey";

-- DropTable
DROP TABLE "UserDataRequest";

-- CreateTable
CREATE TABLE "tbl_user_data_request" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "user_email" TEXT NOT NULL,
    "status_id" BIGINT NOT NULL DEFAULT 4,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_user_data_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_user_data_request_id_idx" ON "tbl_user_data_request"("id");

-- AddForeignKey
ALTER TABLE "tbl_user_data_request" ADD CONSTRAINT "tbl_user_data_request_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_user_data_request" ADD CONSTRAINT "tbl_user_data_request_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "tbl_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
