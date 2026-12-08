const prisma = require("../utils/prisma");

function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

async function move({ productId, type, quantity, note, purchaseRequestId }, userId) {
  const amount = Number(quantity);
  if (!Number.isInteger(amount) || amount <= 0 || !["IN", "OUT", "ADJUSTMENT"].includes(type)) {
    fail("Некорректный тип или количество операции");
  }
  return prisma.$transaction(async tx => {
    const product = await tx.product.findUnique({ where: { id: Number(productId) } });
    if (!product) fail("Товар не найден", 404);
    let next = product.quantity;
    if (type === "IN") next += amount;
    if (type === "OUT") next -= amount;
    if (type === "ADJUSTMENT") next = amount;
    if (next < 0) fail("На складе недостаточно товара");
    let request = null;
    if (purchaseRequestId) {
      request = await tx.purchaseRequest.findUnique({ where: { id: Number(purchaseRequestId) } });
      if (!request || request.productId !== product.id || request.status !== "APPROVED" || type !== "IN") {
        fail("Можно закрыть только одобренный запрос на этот товар операцией поступления");
      }
    }
    await tx.product.update({ where: { id: product.id }, data: { quantity: next } });
    const movement = await tx.stockMovement.create({
      data: {
        productId: product.id, type, quantity: amount, quantityBefore: product.quantity,
        note, userId, ...(request ? { purchaseRequestId: request.id } : {})
      },
      include: { product: true, user: { select: { name: true } } }
    });
    if (request) await tx.purchaseRequest.update({ where: { id: request.id }, data: { status: "RECEIVED" } });
    return movement;
  });
}

async function cancelMovementTx(tx, movementId, adminId, reason) {
  const movement = await tx.stockMovement.findUnique({
    where: { id: Number(movementId) },
    include: { product: true, purchaseRequest: true }
  });
  if (!movement) fail("Операция не найдена", 404);
  if (movement.status === "CANCELLED") fail("Операция уже отменена");
  let difference;
  if (movement.type === "IN") difference = -movement.quantity;
  else if (movement.type === "OUT") difference = movement.quantity;
  else {
    if (movement.quantityBefore === null || movement.quantityBefore === undefined) {
      fail("Нельзя автоматически отменить старую корректировку: для неё не сохранён остаток до операции");
    }
    difference = movement.quantityBefore - movement.quantity;
  }
  const next = movement.product.quantity + difference;
  if (next < 0) fail("Отмена приведёт к отрицательному остатку. Сначала проверьте последующие движения товара");
  await tx.product.update({ where: { id: movement.productId }, data: { quantity: next } });
  const cancelled = await tx.stockMovement.update({
    where: { id: movement.id },
    data: {
      status: "CANCELLED",
      cancellationNote: reason ? String(reason).trim() : null,
      cancelledAt: new Date(),
      cancelledById: adminId
    },
    include: { product: true, user: { select: { name: true } }, cancelledBy: { select: { name: true } } }
  });
  if (movement.purchaseRequestId && movement.purchaseRequest?.status === "RECEIVED") {
    await tx.purchaseRequest.update({ where: { id: movement.purchaseRequestId }, data: { status: "APPROVED" } });
  }
  await tx.operationCancellationRequest.updateMany({
    where: { movementId: movement.id, status: "PENDING" },
    data: {
      status: "APPROVED",
      reviewerId: adminId,
      reviewComment: reason ? String(reason).trim() : "Операция отменена администратором"
    }
  });
  return cancelled;
}

async function cancelMovement(id, adminId, reason) {
  return prisma.$transaction(tx => cancelMovementTx(tx, id, adminId, reason));
}

async function history(user) {
  return prisma.stockMovement.findMany({
    where: user.role === "ADMIN" ? {} : { userId: user.id },
    include: {
      product: true,
      user: { select: { name: true } },
      cancelledBy: { select: { name: true } },
      cancellationRequests: {
        include: { requester: { select: { name: true } }, reviewer: { select: { name: true } } },
        orderBy: { createdAt: "desc" }
      }
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });
}

async function requestCancellation(movementId, comment, requesterId) {
  const text = String(comment || "").trim();
  if (text.length < 3) fail("Добавьте комментарий не короче 3 символов");
  const movement = await prisma.stockMovement.findUnique({ where: { id: Number(movementId) } });
  if (!movement) fail("Операция не найдена", 404);
  if (movement.userId !== requesterId) fail("Можно запросить отмену только собственной операции", 403);
  if (movement.status === "CANCELLED") fail("Операция уже отменена");
  const pending = await prisma.operationCancellationRequest.findFirst({
    where: { movementId: movement.id, status: "PENDING" }
  });
  if (pending) fail("Для этой операции уже есть ожидающий запрос");
  return prisma.operationCancellationRequest.create({
    data: { movementId: movement.id, requesterId, comment: text },
    include: {
      movement: { include: { product: true } },
      requester: { select: { name: true } }
    }
  });
}

async function listCancellationRequests(user) {
  return prisma.operationCancellationRequest.findMany({
    where: user.role === "ADMIN" ? {} : { requesterId: user.id },
    include: {
      movement: { include: { product: true, user: { select: { name: true } } } },
      requester: { select: { name: true } },
      reviewer: { select: { name: true } }
    },
    orderBy: { createdAt: "desc" }
  });
}

async function reviewCancellationRequest(id, status, reviewerId, reviewComment) {
  if (!["APPROVED", "REJECTED"].includes(status)) fail("Допустимые решения: APPROVED или REJECTED");
  return prisma.$transaction(async tx => {
    const request = await tx.operationCancellationRequest.findUnique({ where: { id: Number(id) } });
    if (!request) fail("Запрос на отмену не найден", 404);
    if (request.status !== "PENDING") fail("Этот запрос уже рассмотрен");
    if (status === "APPROVED") {
      await cancelMovementTx(tx, request.movementId, reviewerId, reviewComment || request.comment);
    } else {
      await tx.operationCancellationRequest.update({
        where: { id: request.id },
        data: {
          status,
          reviewerId,
          reviewComment: reviewComment ? String(reviewComment).trim() : null
        }
      });
    }
    return tx.operationCancellationRequest.findUnique({
      where: { id: request.id },
      include: {
        movement: { include: { product: true } },
        requester: { select: { name: true } },
        reviewer: { select: { name: true } }
      }
    });
  });
}

module.exports = { move, history, cancelMovement, requestCancellation, listCancellationRequests, reviewCancellationRequest };
