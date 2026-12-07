require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../src/utils/prisma");

async function main() {
  const accounts = [
    { name: "Администратор LUME", email: "admin@lume.kz", password: "Admin123!", role: "ADMIN" },
    { name: "Сотрудник склада", email: "employee@lume.kz", password: "Employee123!", role: "EMPLOYEE" },
    { name: "Пользователь LUME", email: "user@lume.kz", password: "User123!", role: "USER" }
  ];
  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 10);
    await prisma.user.upsert({
      where: { email: account.email },
      update: { role: account.role },
      create: { name: account.name, email: account.email, passwordHash, role: account.role }
    });
  }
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
