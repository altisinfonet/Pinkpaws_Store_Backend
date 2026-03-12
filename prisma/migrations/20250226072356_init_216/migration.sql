-- CreateTable
CREATE TABLE "tbl_awb_service_types" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "tbl_awb_service_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_awb_service_types_title_key" ON "tbl_awb_service_types"("title");
