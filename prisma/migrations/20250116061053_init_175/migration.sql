-- CreateEnum
CREATE TYPE "PushNotificationType" AS ENUM ('ALL_USER', 'RESENT_VIEW');

-- CreateTable
CREATE TABLE "tbl_push_notifications" (
    "id" BIGSERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "image" TEXT,
    "notification_type" "PushNotificationType" NOT NULL,

    CONSTRAINT "tbl_push_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tbl_push_notifications_id_idx" ON "tbl_push_notifications"("id");
