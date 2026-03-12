-- CreateTable
CREATE TABLE "tbl_admin_settings" (
    "id" BIGSERIAL NOT NULL,
    "setting_id" TEXT NOT NULL,
    "metadata" TEXT NOT NULL,

    CONSTRAINT "tbl_admin_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_admin_settings_setting_id_idx" ON "tbl_admin_settings"("setting_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_admin_settings_setting_id_key" ON "tbl_admin_settings"("setting_id");
