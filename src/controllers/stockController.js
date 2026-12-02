const service = require("../services/stockService");
exports.move = async (req, res) => res.status(201).json(await service.move(req.body, req.user.id));
exports.history = async (req, res) => res.json(await service.history());
