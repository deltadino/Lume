require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../src/utils/prisma");

const EUR_TO_KZT = 495.6;

const furniture = [
  {
    legacySku: "LUM-SOF-001",
    sku: "LUME-RB-ELVA",
    name: "Диван Rolf Benz ELVA",
    brand: "Rolf Benz",
    category: "Диваны",
    material: "Ткань или кожа в зависимости от комплектации",
    description: "Компактный дизайнерский диван с мягкими округлыми формами. Варианты обивки и исполнения зависят от комплектации.",
    priceEur: 3126
  },
  {
    legacySku: "LUM-TBL-002",
    sku: "LUME-RB-50",
    name: "Диван Rolf Benz 50",
    brand: "Rolf Benz",
    category: "Диваны",
    material: "Ткань или натуральная кожа",
    description: "Премиальный модульный диван. Позволяет создавать прямые и угловые конфигурации.",
    priceEur: 6296
  },
  {
    legacySku: "LUM-CHR-003",
    sku: "LUME-COR-CON",
    name: "Диван COR Conseta",
    brand: "COR",
    category: "Диваны",
    material: "Ткань или кожа",
    description: "Модульный дизайнерский диван с различными вариантами размеров, модулей и обивки.",
    priceEur: 7750
  },
  {
    legacySku: "LUM-CAB-004",
    sku: "LUME-COR-MELL",
    name: "Диван COR Mell",
    brand: "COR",
    category: "Диваны",
    material: "Тканевая обивка",
    description: "Современный диван с лаконичным силуэтом и мягкими подушками. Исполнение зависит от выбранной комплектации.",
    priceEur: 5995
  },
  {
    sku: "LUME-BRU-MOU",
    name: "Диван Brühl Moule",
    brand: "Brühl",
    category: "Диваны",
    material: "Ткань или кожа в зависимости от исполнения",
    description: "Модульный диван с возможностью изменения конфигурации и выбора обивки.",
    priceEur: 5468
  },
  {
    sku: "LUME-HIM-9687",
    name: "Кресло-реклайнер Himolla 9687",
    brand: "Himolla",
    category: "Кресла",
    material: "Тканевая обивка",
    description: "Функциональное кресло с регулируемым положением спинки и механизмом отдыха. Опции зависят от комплектации.",
    priceEur: 1149
  },
  {
    sku: "LUME-HIM-7804",
    name: "Кресло Himolla 7804 S-LOUNGER",
    brand: "Himolla",
    category: "Кресла",
    material: "Ткань или натуральная кожа",
    description: "Кресло-реклайнер с откидной спинкой и выдвижной подставкой для ног. Доступны различные варианты исполнения.",
    priceEur: 2010
  },
  {
    sku: "LUME-FF-LEYA",
    name: "Стул Freifrau Leya",
    brand: "Freifrau",
    category: "Стулья",
    material: "Кожаная или тканевая обивка, металлический каркас",
    description: "Дизайнерский мягкий стул с округлой спинкой и комфортным сиденьем.",
    priceEur: 878
  },
  {
    sku: "LUME-MUS-LUCIA",
    name: "Диван Musterring MR LUCIA",
    brand: "Musterring",
    category: "Диваны",
    material: "Ткань или кожа в зависимости от исполнения",
    description: "Двухместный диван с мягкими подушками спинки. Доступны различные варианты обивки.",
    priceEur: 1348
  },
  {
    sku: "LUME-MUS-NAV",
    name: "Обеденный стол Musterring NAVARRA",
    brand: "Musterring",
    category: "Столы",
    material: "Материалы и отделка зависят от исполнения",
    description: "Современный обеденный стол для кухни или столовой. Доступны разные варианты размеров и отделки.",
    priceEur: 1599
  }
];

function priceInKzt(priceEur) {
  return Math.round((priceEur * EUR_TO_KZT) / 1000) * 1000;
}

async function main() {
  const adminHash = await bcrypt.hash("Admin123!", 10);
  const employeeHash = await bcrypt.hash("Employee123!", 10);

  await prisma.user.upsert({
    where: { email: "admin@lume.kz" },
    update: {},
    create: {
      name: "Администратор LUME",
      email: "admin@lume.kz",
      passwordHash: adminHash,
      role: "ADMIN"
    }
  });

  await prisma.user.upsert({
    where: { email: "employee@lume.kz" },
    update: {},
    create: {
      name: "Сотрудник склада",
      email: "employee@lume.kz",
      passwordHash: employeeHash,
      role: "EMPLOYEE"
    }
  });

  const categoryNames = [...new Set(furniture.map(item => item.category))];
  const categories = {};

  for (const name of categoryNames) {
    categories[name] = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }

  for (const item of furniture) {
    const data = {
      sku: item.sku,
      name: item.name,
      description: item.description,
      brand: item.brand,
      material: item.material,
      price: priceInKzt(item.priceEur),
      categoryId: categories[item.category].id
    };

    if (item.legacySku) {
      const legacyProduct = await prisma.product.findUnique({
        where: { sku: item.legacySku }
      });
      const targetProduct = await prisma.product.findUnique({
        where: { sku: item.sku }
      });

      if (legacyProduct && !targetProduct) {
        await prisma.product.update({
          where: { id: legacyProduct.id },
          data
        });
      }
    }

    await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: data.name,
        description: data.description,
        brand: data.brand,
        material: data.material,
        price: data.price,
        categoryId: data.categoryId
      },
      create: {
        ...data,
        quantity: 0,
        minQuantity: 1
      }
    });
  }

  console.log(`Каталог LUME: обработано ${furniture.length} моделей мебели.`);
}

main()
  .catch(error => {
    console.error("Ошибка заполнения базы данных:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
