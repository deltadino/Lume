function notFound(req, res) {
  res.status(404).json({ message: "Маршрут не найден" });
}
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  res.status(status).json({ message: status === 500 ? "Внутренняя ошибка сервера" : err.message });
}
module.exports = { notFound, errorHandler };
