const fs = require("fs");
const path = require("path");
const prisma = require("../utils/prisma");
const service = require("../services/productService");

const uploadsDir = path.resolve(process.cwd(), "uploads");

async function deleteImage(imagePath) {
  if (!imagePath || !imagePath.startsWith("/uploads/")) return;
  const filename = path.basename(imagePath);
  const fullPath = path.join(uploadsDir, filename);
  if (!fullPath.startsWith(uploadsDir + path.sep)) return;
  try {
    await fs.promises.unlink(fullPath);
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Не удалось удалить файл изображения:", error);
  }
}

async function create(req, res, next) {
  try {
    const product = await service.create({
      ...req.body,
      ...(req.file ? { image: `/uploads/${req.file.filename}` } : {})
    });
    return res.status(201).json(product);
  } catch (error) {
    if (req.file) await deleteImage(`/uploads/${req.file.filename}`);
    return next(error);
  }
}

async function update(req, res, next) {
  let previousImage;
  try {
    const current = await prisma.product.findUnique({
      where: { id: Number(req.params.id) },
      select: { image: true }
    });
    previousImage = current?.image;
    const product = await service.update(req.params.id, {
      ...req.body,
      ...(req.file ? { image: `/uploads/${req.file.filename}` } : {})
    });
    if (req.file && previousImage && previousImage !== product.image) {
      await deleteImage(previousImage);
    }
    return res.json(product);
  } catch (error) {
    if (req.file) await deleteImage(`/uploads/${req.file.filename}`);
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const current = await prisma.product.findUnique({
      where: { id: Number(req.params.id) },
      select: { image: true }
    });
    await service.remove(req.params.id);
    if (current?.image) await deleteImage(current.image);
    return res.json({ message: "Товар удалён" });
  } catch (error) {
    return next(error);
  }
}

exports.list = async (req, res) => res.json(await service.list(req.query));
exports.create = create;
exports.update = update;
exports.remove = remove;
