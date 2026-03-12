/*
  Warnings:

  - You are about to drop the `TheamOptions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "TheamOptions";

-- CreateTable
CREATE TABLE "tbl_theam_options" (
    "id" BIGSERIAL NOT NULL,
    "office_address" TEXT NOT NULL,
    "office_phone" TEXT NOT NULL,
    "office_emial" TEXT NOT NULL,
    "site_logo" TEXT NOT NULL,
    "site_name" TEXT NOT NULL,
    "support_days" TEXT NOT NULL,
    "support_time_start" TEXT NOT NULL,
    "support_time_end" TEXT NOT NULL,
    "support_phone" TEXT NOT NULL,
    "support_email" TEXT NOT NULL,
    "links" TEXT NOT NULL,

    CONSTRAINT "tbl_theam_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_theam_options_id_idx" ON "tbl_theam_options"("id");
