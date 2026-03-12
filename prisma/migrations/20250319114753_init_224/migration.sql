-- CreateTable
CREATE TABLE "tbl_gst_state_code" (
    "id" BIGSERIAL NOT NULL,
    "gst_code" TEXT NOT NULL,
    "state_code" TEXT,
    "state_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_gst_state_code_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_gst_state_code_id_idx" ON "tbl_gst_state_code"("id");
