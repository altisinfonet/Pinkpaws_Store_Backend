-- CreateTable
CREATE TABLE "TheamOptions" (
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

    CONSTRAINT "TheamOptions_pkey" PRIMARY KEY ("id")
);
