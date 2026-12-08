CREATE TYPE "MovementStatus" AS ENUM ('ACTIVE', 'CANCELLED');
CREATE TYPE "CancellationRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "StockMovement"
  ADD COLUMN "quantityBefore" INTEGER,
  ADD COLUMN "status" "MovementStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "cancellationNote" TEXT,
  ADD COLUMN "cancelledAt" TIMESTAMP(3),
  ADD COLUMN "cancelledById" INTEGER;

ALTER TABLE "StockMovement"
  ADD CONSTRAINT "StockMovement_cancelledById_fkey"
  FOREIGN KEY ("cancelledById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "OperationCancellationRequest" (
  "id" SERIAL PRIMARY KEY,
  "movementId" INTEGER NOT NULL REFERENCES "StockMovement"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "requesterId" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "comment" TEXT NOT NULL,
  "status" "CancellationRequestStatus" NOT NULL DEFAULT 'PENDING',
  "reviewerId" INTEGER REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "reviewComment" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX "OperationCancellationRequest_status_createdAt_idx"
  ON "OperationCancellationRequest"("status", "createdAt");
CREATE INDEX "OperationCancellationRequest_requesterId_createdAt_idx"
  ON "OperationCancellationRequest"("requesterId", "createdAt");
