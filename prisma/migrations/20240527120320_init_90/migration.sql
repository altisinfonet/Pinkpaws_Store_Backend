/*
  Warnings:

  - You are about to drop the column `url` on the `tbl_product_video_types` table. All the data in the column will be lost.
  - You are about to drop the `ProductVideo` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ProductVideo" DROP CONSTRAINT "ProductVideo_video_type_id_fkey";

-- AlterTable
ALTER TABLE "tbl_product_video_types" DROP COLUMN "url";

-- DropTable
DROP TABLE "ProductVideo";

-- CreateTable
CREATE TABLE "tbl_product_videos" (
    "id" BIGSERIAL NOT NULL,
    "video_type_id" BIGINT,
    "url" TEXT,

    CONSTRAINT "tbl_product_videos_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_product_videos" ADD CONSTRAINT "tbl_product_videos_video_type_id_fkey" FOREIGN KEY ("video_type_id") REFERENCES "tbl_product_video_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
