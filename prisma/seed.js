require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../src/utils/prisma");

async function main() {
  const adminHash = await bcrypt.hash("Admin123!", 10);
  const employeeHash = await bcrypt.hash("Employee123!", 10);
  await prisma.user.upsert({ where: { email: "admin@lume.kz" }, update: {}, create: { name: "Администратор LUME", email: "admin@lume.kz", passwordHash: adminHash, role: "ADMIN" } });
  await prisma.user.upsert({ where: { email: "employee@lume.kz" }, update: {}, create: { name: "Сотрудник склада", email: "employee@lume.kz", passwordHash: employeeHash, role: "EMPLOYEE" } });
  const names = ["Диваны", "Столы", "Стулья", "Шкафы", "Кровати"];
  const categories = {};
  for (const name of names) categories[name] = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  const examples = [
    ["LUM-SOF-001", "Диван Modena", "Модульный диван, ткань букле", "Modena", "Букле", 12, 3, 289000, "Диваны"],
    ["LUM-TBL-002", "Стол Verona", "Обеденный стол из массива", "Verona", "Дуб", 7, 2, 165000, "Столы"],
    ["LUM-CHR-003", "Стул Arco", "Стул с металлическими ножками", "Arco", "Металл, велюр", 24, 5, 42000, "Стулья"],
    ["LUM-CAB-004", "Шкаф Milano", "Шкаф для гостиной", "Milano", "МДФ", 2, 4, 310000, "Шкафы"]
  ];
  for (const [sku,name,description,brand,material,quantity,minQuantity,price,category] of examples) {
    await prisma.product.upsert({ where: { sku }, update: {}, create: { sku,name,description,brand,material,quantity,minQuantity,price,categoryId: categories[category].id } });
  }
}
main().finally(() => prisma.$disconnect());
