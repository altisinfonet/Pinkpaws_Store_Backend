-- CreateTable
CREATE TABLE "tbl_admin_log" (
    "id" BIGSERIAL NOT NULL,
    "note" TEXT NOT NULL,
    "field" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_admin_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_admin_log_id_idx" ON "tbl_admin_log"("id");
