-- CreateTable
CREATE TABLE "_GiftCardRedeemedBy" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_GiftCardRedeemedBy_AB_unique" ON "_GiftCardRedeemedBy"("A", "B");

-- CreateIndex
CREATE INDEX "_GiftCardRedeemedBy_B_index" ON "_GiftCardRedeemedBy"("B");

-- AddForeignKey
ALTER TABLE "_GiftCardRedeemedBy" ADD CONSTRAINT "_GiftCardRedeemedBy_A_fkey" FOREIGN KEY ("A") REFERENCES "tbl_giftcards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GiftCardRedeemedBy" ADD CONSTRAINT "_GiftCardRedeemedBy_B_fkey" FOREIGN KEY ("B") REFERENCES "tbl_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
