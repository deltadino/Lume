const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../utils/prisma");

async function register({ name, email, password, role = "EMPLOYEE" }) {
  if (!name || !email || !password || password.length < 6) {
    const error = new Error("Укажите имя, email и пароль не короче 6 символов");
    error.status = 400;
    throw error;
  }
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    const error = new Error("Пользователь с таким email уже существует");
    error.status = 400;
    throw error;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.create({ data: { name, email, passwordHash, role } });
}

async function login(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const error = new Error("Неверный email или пароль");
    error.status = 401;
    throw error;
  }
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "8h" });
  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

async function guestLogin() {
  const token = jwt.sign({ role: "GUEST" }, process.env.JWT_SECRET, { expiresIn: "4h" });
  return { token, user: { id: null, name: "Гость", email: null, role: "GUEST" } };
}

module.exports = { register, login, guestLogin };
