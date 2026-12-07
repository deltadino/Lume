const prisma = require("../utils/prisma");

async function create(data, requesterId) {
  const quantity = Number(data.quantity);
  if (!Number.isInteger(quantity) || quantity <= 0 || !data.productId || !String(data.reason || "").trim()) {
    const error = new Error("Укажите товар, положительное количество и причину запроса");
    error.status = 400;
    throw error;
  }
  const product = await prisma.product.findUnique({ where: { id: Number(data.productId) } });
  if (!product) {
    const error = new Error("Товар не найден");
    error.status = 404;
    throw error;
  }
  return prisma.purchaseRequest.create({
    data: { productId: product.id, quantity, reason: String(data.reason).trim(), comment: data.comment || null, requesterId },
    include: { product: true, requester: { select: { id: true, name: true, email: true } } }
  });
}

async function list(user) {
  return prisma.purchaseRequest.findMany({
    where: user.role === "ADMIN" ? {} : { requesterId: user.id },
    include: {
      product: true,
      requester: { select: { id: true, name: true } },
      reviewer: { select: { id: true, name: true } }
    },
    orderBy: { createdAt: "desc" }
  });
}

async function review(id, status, reviewerId, comment) {
  if (!["APPROVED", "REJECTED"].includes(status)) {
    const error = new Error("Допустимые решения: APPROVED или REJECTED");
    error.status = 400;
    throw error;
  }
  const request = await prisma.purchaseRequest.findUnique({ where: { id: Number(id) } });
  if (!request) {
    const error = new Error("Запрос не найден");
    error.status = 404;
    throw error;
  }
  if (request.status !== "PENDING") {
    const error = new Error("Этот запрос уже рассмотрен");
    error.status = 400;
    throw error;
  }
  return prisma.purchaseRequest.update({
    where: { id: request.id },
    data: { status, reviewerId, ...(comment !== undefined ? { comment } : {}) },
    include: { product: true, requester: { select: { id: true, name: true } }, reviewer: { select: { id: true, name: true } } }
  });
}

module.exports = { create, list, review };
