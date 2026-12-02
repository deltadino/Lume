const service = require("../services/productService");
exports.list = async (req, res) => res.json(await service.list(req.query));
exports.create = async (req, res) => res.status(201).json(await service.create({ ...req.body, ...(req.file ? { image: `/uploads/${req.file.filename}` } : {}) }));
exports.update = async (req, res) => res.json(await service.update(req.params.id, { ...req.body, ...(req.file ? { image: `/uploads/${req.file.filename}` } : {}) }));
exports.remove = async (req, res) => { await service.remove(req.params.id); res.json({ message: "Товар удалён" }); };
