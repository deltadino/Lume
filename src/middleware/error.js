function notFound(req, res) {
  res.status(404).json({ message: "Маршрут не найден" });
}

function errorHandler(err, req, res, next) {
  console.error("LUME ERROR:", err);

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      message: "Фотография должна быть не больше 3 МБ"
    });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({
      message: "Ошибка загрузки фотографии: " + err.message
    });
  }

  if (err.message === "Разрешены только JPG, PNG и WEBP") {
    return res.status(400).json({ message: err.message });
  }

  const status = err.status || 500;

  res.status(status).json({
    message: status === 500
      ? "Внутренняя ошибка сервера"
      : err.message
  });
}

module.exports = { notFound, errorHandler };
