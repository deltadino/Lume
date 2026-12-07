ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'USER';
ALTER TYPE "Role" ALTER ATTRIBUTE IF EXISTS "x" TYPE TEXT;
CREATE TYPE "PurchaseRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'RECEIVED');

ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'USER';

CREATE TABLE "PurchaseRequest" (
  "id" SERIAL PRIMARY KEY,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "reason" TEXT NOT NULL,
  "comment" TEXT,
  "status" "PurchaseRequestStatus" NOT NULL DEFAULT 'PENDING',
  "productId" INTEGER NOT NULL REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "requesterId" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "reviewerId" INTEGER REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

ALTER TABLE "StockMovement"
ADD COLUMN "purchaseRequestId" INTEGER REFERENCES "PurchaseRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "PurchaseRequest_status_createdAt_idx" ON "PurchaseRequest"("status", "createdAt");
CREATE INDEX "PurchaseRequest_requesterId_createdAt_idx" ON "PurchaseRequest"("requesterId", "createdAt");
