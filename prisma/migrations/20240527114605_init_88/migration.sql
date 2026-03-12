-- CreateTable
CREATE TABLE "tbl_product_video_types" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT,
    "url" TEXT,
    "deleted_at" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tbl_product_video_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVideo" (
    "id" BIGSERIAL NOT NULL,
    "video_type_id" BIGINT,

    CONSTRAINT "ProductVideo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductVideo_video_type_id_key" ON "ProductVideo"("video_type_id");

-- AddForeignKey
ALTER TABLE "ProductVideo" ADD CONSTRAINT "ProductVideo_video_type_id_fkey" FOREIGN KEY ("video_type_id") REFERENCES "tbl_product_video_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
