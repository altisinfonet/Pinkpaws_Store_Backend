-- CreateTable
CREATE TABLE "tbl_app_version" (
    "id" BIGSERIAL NOT NULL,
    "android" TEXT NOT NULL,
    "ios" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_app_version_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_app_version_id_idx" ON "tbl_app_version"("id");
