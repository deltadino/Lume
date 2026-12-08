const service = require("../services/authService");
exports.login = async (req, res) => res.json(await service.login(req.body.email, req.body.password));
exports.guest = async (req, res) => res.json(await service.guestLogin());
exports.register = async (req, res) => {
  const user = await service.register(req.body);
  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
};
