const prisma = require("../utils/prisma");

async function list({ search = "", categoryId, lowStock } = {}) {
  const where = {
    AND: [
      search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { sku: { contains: search, mode: "insensitive" } }] } : {},
      categoryId ? { categoryId: Number(categoryId) } : {}
    ]
  };
  const products = await prisma.product.findMany({
    where,
    include: { category: true },
    orderBy: { updatedAt: "desc" }
  });
  return lowStock === "true" ? products.filter(p => p.quantity <= p.minQuantity) : products;
}
async function create(data) {
  return prisma.product.create({ data: { ...data, quantity: Number(data.quantity || 0), minQuantity: Number(data.minQuantity || 3), price: Number(data.price), categoryId: Number(data.categoryId) }, include: { category: true } });
}
async function update(id, data) {
  return prisma.product.update({ where: { id: Number(id) }, data: { ...data, ...(data.price !== undefined ? { price: Number(data.price) } : {}), ...(data.categoryId !== undefined ? { categoryId: Number(data.categoryId) } : {}) }, include: { category: true } });
}
async function remove(id) {
  return prisma.product.delete({ where: { id: Number(id) } });
}
module.exports = { list, create, update, remove };
