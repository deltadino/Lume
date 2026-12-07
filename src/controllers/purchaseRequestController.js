const service = require("../services/purchaseRequestService");
exports.create = async (req, res) => res.status(201).json(await service.create(req.body, req.user.id));
exports.list = async (req, res) => res.json(await service.list(req.user));
exports.review = async (req, res) => res.json(await service.review(req.params.id, req.body.status, req.user.id, req.body.comment));
