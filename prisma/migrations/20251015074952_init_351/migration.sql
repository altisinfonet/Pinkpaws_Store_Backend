-- CreateTable
CREATE TABLE "tbl_giftcard_assignments" (
    "id" BIGSERIAL NOT NULL,
    "giftCardId" BIGINT NOT NULL,
    "assignedTo" TEXT NOT NULL,
    "assignmentType" TEXT NOT NULL,
    "userId" BIGINT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_giftcard_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_giftcard_assignments_giftCardId_assignedTo_assignmentTy_key" ON "tbl_giftcard_assignments"("giftCardId", "assignedTo", "assignmentType");

-- AddForeignKey
ALTER TABLE "tbl_giftcard_assignments" ADD CONSTRAINT "tbl_giftcard_assignments_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "tbl_giftcards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_giftcard_assignments" ADD CONSTRAINT "tbl_giftcard_assignments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "tbl_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
