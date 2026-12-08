const jwt = require("jsonwebtoken");
const prisma = require("../utils/prisma");

async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Требуется авторизация" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role === "GUEST") {
      req.user = { id: null, name: "Гость", email: null, role: "GUEST" };
      return next();
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, name: true, email: true, role: true }
    });
    if (!user) return res.status(401).json({ message: "Пользователь не найден" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Недействительный токен" });
  }
}

function allowRoles(...roles) {
  return (req, res, next) => roles.includes(req.user?.role)
    ? next()
    : res.status(403).json({ message: "Недостаточно прав" });
}

module.exports = { authenticate, allowRoles };
