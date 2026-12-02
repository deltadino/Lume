const prisma = require("../utils/prisma");

async function move({ productId, type, quantity, note }, userId) {
  const amount = Number(quantity);
  if (!Number.isInteger(amount) || amount <= 0 || !["IN", "OUT", "ADJUSTMENT"].includes(type)) {
    const error = new Error("Некорректный тип или количество операции");
    error.status = 400;
    throw error;
  }
  return prisma.$transaction(async tx => {
    const product = await tx.product.findUnique({ where: { id: Number(productId) } });
    if (!product) {
      const error = new Error("Товар не найден");
      error.status = 404;
      throw error;
    }
    let next = product.quantity;
    if (type === "IN") next += amount;
    if (type === "OUT") next -= amount;
    if (type === "ADJUSTMENT") next = amount;
    if (next < 0) {
      const error = new Error("На складе недостаточно товара");
      error.status = 400;
      throw error;
    }
    await tx.product.update({ where: { id: product.id }, data: { quantity: next } });
    return tx.stockMovement.create({ data: { productId: product.id, type, quantity: amount, note, userId }, include: { product: true, user: { select: { name: true } } } });
  });
}
async function history() {
  return prisma.stockMovement.findMany({ include: { product: true, user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
}
module.exports = { move, history };
