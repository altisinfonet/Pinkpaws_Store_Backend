-- CreateTable
CREATE TABLE "tbl_theam_options" (
    "id" BIGSERIAL NOT NULL,
    "office_address" TEXT,
    "office_phone" TEXT,
    "office_emial" TEXT,
    "site_logo" TEXT,
    "site_name" TEXT,
    "support_days" TEXT,
    "support_time_start" TEXT,
    "support_time_end" TEXT,
    "support_phone" TEXT,
    "support_email" TEXT,
    "links" TEXT,
    "office_branch" TEXT,
    "office_gstin" TEXT,

    CONSTRAINT "tbl_theam_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_theam_options_id_idx" ON "tbl_theam_options"("id");
