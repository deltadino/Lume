const service = require("../services/stockService");
exports.move = async (req, res) => res.status(201).json(await service.move(req.body, req.user.id));
exports.history = async (req, res) => res.json(await service.history(req.user));
exports.cancel = async (req, res) => res.json(await service.cancelMovement(req.params.id, req.user.id, req.body.reason));
exports.requestCancellation = async (req, res) => res.status(201).json(await service.requestCancellation(req.params.id, req.body.comment, req.user.id));
exports.cancellationRequests = async (req, res) => res.json(await service.listCancellationRequests(req.user));
exports.reviewCancellation = async (req, res) => res.json(await service.reviewCancellationRequest(req.params.id, req.body.status, req.user.id, req.body.comment));
