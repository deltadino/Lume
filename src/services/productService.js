const prisma = require("../utils/prisma");

async function list({ search = "", categoryId, lowStock } = {}) {
  const products = await prisma.product.findMany({
    where: {
      AND: [
        search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { sku: { contains: search, mode: "insensitive" } }] } : {},
        categoryId ? { categoryId: Number(categoryId) } : {}
      ]
    },
    include: { category: true },
    orderBy: { updatedAt: "desc" }
  });
  return lowStock === "true" ? products.filter(p => p.quantity <= p.minQuantity) : products;
}

function normalizeProductData(data, partial = false) {
  const result = { ...data };
  for (const field of ["quantity", "minQuantity", "categoryId"]) {
    if (result[field] !== undefined) {
      const value = Number(result[field]);
      if (!Number.isInteger(value) || value < 0 || (field === "categoryId" && value === 0)) {
        const error = new Error(`Поле ${field} должно содержать корректное целое число`);
        error.status = 400;
        throw error;
      }
      result[field] = value;
    }
  }
  if (result.price !== undefined) {
    result.price = Number(result.price);
    if (!Number.isFinite(result.price) || result.price < 0) {
      const error = new Error("Цена должна быть корректным неотрицательным числом");
      error.status = 400;
      throw error;
    }
  }
  if (!partial) {
    result.quantity = result.quantity ?? 0;
    result.minQuantity = result.minQuantity ?? 3;
  }
  return result;
}

async function create(data) {
  return prisma.product.create({
    data: normalizeProductData(data),
    include: { category: true }
  });
}

async function update(id, data) {
  return prisma.product.update({
    where: { id: Number(id) },
    data: normalizeProductData(data, true),
    include: { category: true }
  });
}

async function remove(id) {
  return prisma.product.delete({ where: { id: Number(id) } });
}

module.exports = { list, create, update, remove };
