/*
  Warnings:

  - You are about to drop the column `image_url` on the `tbl_testimonials` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_testimonials" DROP COLUMN "image_url";

-- CreateTable
CREATE TABLE "tbl_testimonial_images" (
    "id" BIGSERIAL NOT NULL,
    "testimonialId" BIGINT NOT NULL,
    "image_url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_testimonial_images_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "tbl_testimonial_images" ADD CONSTRAINT "tbl_testimonial_images_testimonialId_fkey" FOREIGN KEY ("testimonialId") REFERENCES "tbl_testimonials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
