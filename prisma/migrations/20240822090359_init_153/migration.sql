/*
  Warnings:

  - You are about to drop the `APICLIENT` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_settings` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "user_settings" DROP CONSTRAINT "user_settings_user_id_fkey";

-- DropTable
DROP TABLE "APICLIENT";

-- DropTable
DROP TABLE "user_settings";

-- CreateTable
CREATE TABLE "tbl_user_settings" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "metadata" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_user_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_api_clients" (
    "id" BIGSERIAL NOT NULL,
    "api_key" TEXT NOT NULL,
    "api_secret" TEXT NOT NULL,

    CONSTRAINT "tbl_api_clients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_user_settings_user_id_key" ON "tbl_user_settings"("user_id");

-- CreateIndex
CREATE INDEX "tbl_api_clients_api_key_idx" ON "tbl_api_clients"("api_key");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_api_clients_api_key_api_secret_key" ON "tbl_api_clients"("api_key", "api_secret");

-- AddForeignKey
ALTER TABLE "tbl_user_settings" ADD CONSTRAINT "tbl_user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "tbl_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
