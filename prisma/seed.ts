import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { loadEnvConfig } from "@next/env";
import { hashPassword } from "../features/auth/auth.password";

// Seed is run by Prisma CLI, so load the same .env.local files as Next.js.
loadEnvConfig(process.cwd());

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error("DATABASE_URL must be configured");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: DATABASE_URL })
});

type CategorySeed = {
  description: string;
  image: string;
  name: string;
  seoDescription: string;
  seoTitle: string;
  slug: string;
};

type ProductSeed = {
  categorySlug: string;
  colorOptions: string[];
  description: string;
  images: Array<{
    alt: string;
    url: string;
  }>;
  inStock: boolean;
  isFeatured?: boolean;
  mainImage: string;
  materialOptions: string[];
  oldPrice?: number;
  price: number;
  printTimeHours: number;
  seoDescription: string;
  seoTitle: string;
  shortDescription: string;
  sizeOptions: string[];
  slug: string;
  title: string;
};

const adminUser = {
  email: "admin@futurelab.ru",
  name: "Admin",
  password: process.env.SEED_ADMIN_PASSWORD
};

const managerUser = {
  email: "operator@futurelab.ru",
  name: "Future Lab Manager",
  password: process.env.SEED_MANAGER_PASSWORD
};

const categories: CategorySeed[] = [
  {
    name: "Фигурки",
    slug: "figurki",
    description: "Коллекционные фигурки, миниатюры и декоративные модели.",
    image: "/demo-categories/figurki.svg",
    seoTitle: "3D-печатные фигурки",
    seoDescription: "Фигурки и миниатюры для заказа в магазине 3D-печати."
  },
  {
    name: "Аксессуары",
    slug: "aksessuary",
    description: "Практичные держатели, органайзеры и небольшие бытовые детали.",
    image: "/demo-categories/aksessuary.svg",
    seoTitle: "Аксессуары 3D-печати",
    seoDescription: "Держатели, органайзеры и полезные аксессуары, напечатанные на 3D-принтере."
  },
  {
    name: "Прототипы",
    slug: "prototipy",
    description: "Корпуса, макеты и функциональные прототипы для проверки идей.",
    image: "/demo-products/iot-case.svg",
    seoTitle: "3D-прототипирование",
    seoDescription: "Прототипы корпусов и изделий для проверки формы и эргономики."
  },
  {
    name: "Декор",
    slug: "dekor",
    description: "Интерьерные изделия, вазы, панно и параметрический декор.",
    image: "/demo-categories/dekor.svg",
    seoTitle: "Декор 3D-печати",
    seoDescription: "Интерьерный декор и параметрические изделия, созданные 3D-печатью."
  },
  {
    name: "Запчасти",
    slug: "zapchasti",
    description: "Небольшие функциональные детали, крепления и инженерные механизмы.",
    image: "/demo-categories/zapchasti.svg",
    seoTitle: "3D-печатные запчасти",
    seoDescription: "Функциональные детали и крепления для практических задач 3D-печати."
  },
  {
    name: "Кастомная печать",
    slug: "kastomnaya-pechat",
    description: "Персонализированные изделия и пробные печатные образцы.",
    image: "/demo-products/name-keychain.svg",
    seoTitle: "Кастомная 3D-печать",
    seoDescription: "Индивидуальные изделия и пробники материалов для кастомной 3D-печати."
  }
];

const products: ProductSeed[] = [
  {
    title: "Миниатюра рыцаря для покраски",
    slug: "miniatyura-rycarya-dlya-pokraski",
    categorySlug: "figurki",
    shortDescription: "Детализированная миниатюра для настольных игр и коллекций.",
    description:
      "Фигурка подходит для демонстрации мелкой детализации при 3D-печати. Модель можно использовать как заготовку под ручную покраску или как коллекционный объект.",
    price: 890,
    oldPrice: 1050,
    mainImage: "/demo-products/generated/miniatyura-rycarya-dlya-pokraski.png",
    materialOptions: ["PLA", "Фотополимер"],
    colorOptions: ["Серый", "Белый", "Черный"],
    sizeOptions: ["50 мм", "70 мм"],
    printTimeHours: 5,
    inStock: true,
    isFeatured: true,
    seoTitle: "Миниатюра рыцаря 3D-печати",
    seoDescription: "3D-печатная миниатюра рыцаря для покраски и коллекционирования.",
    images: [{ url: "/demo-products/generated/miniatyura-rycarya-dlya-pokraski.png", alt: "Миниатюра рыцаря для покраски" }]
  },
  {
    title: "Фигурка кота-астронавта",
    slug: "figurka-kota-astronavta",
    categorySlug: "figurki",
    shortDescription: "Декоративная фигурка в космическом стиле для рабочего стола.",
    description:
      "Небольшая декоративная модель с плавными формами и устойчивым основанием. Подходит для витрины интернет-магазина и демонстрации сувенирной 3D-печати.",
    price: 1190,
    mainImage: "/demo-products/generated/figurka-kota-astronavta.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Белый", "Синий", "Графитовый"],
    sizeOptions: ["90 мм", "120 мм"],
    printTimeHours: 6,
    inStock: true,
    seoTitle: "Фигурка кота-астронавта",
    seoDescription: "Сувенирная 3D-фигурка кота-астронавта для интерьера.",
    images: [{ url: "/demo-products/generated/figurka-kota-astronavta.png", alt: "Фигурка кота-астронавта" }]
  },
  {
    title: "Настольная фигурка робота",
    slug: "nastolnaya-figurka-robota",
    categorySlug: "figurki",
    shortDescription: "Компактная фигурка робота для декора и демонстрации печати.",
    description:
      "Модель робота показывает качество печати на простых геометрических формах, выступающих деталях и небольших декоративных элементах.",
    price: 990,
    mainImage: "/demo-products/generated/nastolnaya-figurka-robota.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Серый", "Оранжевый", "Черный"],
    sizeOptions: ["80 мм", "110 мм"],
    printTimeHours: 4,
    inStock: true,
    seoTitle: "Настольная фигурка робота",
    seoDescription: "3D-печатная настольная фигурка робота для декора.",
    images: [{ url: "/demo-products/generated/nastolnaya-figurka-robota.png", alt: "Настольная фигурка робота" }]
  },
  {
    title: "Подставка для смартфона",
    slug: "podstavka-dlya-smartfona",
    categorySlug: "aksessuary",
    shortDescription: "Устойчивая подставка для телефона на рабочий стол.",
    description:
      "Практичный аксессуар для ежедневного использования. Конструкция предусматривает наклон для удобного просмотра экрана и вырез под зарядный кабель.",
    price: 540,
    oldPrice: 650,
    mainImage: "/demo-products/generated/podstavka-dlya-smartfona.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Черный", "Белый", "Синий"],
    sizeOptions: ["Стандарт"],
    printTimeHours: 3,
    inStock: true,
    isFeatured: true,
    seoTitle: "Подставка для смартфона 3D-печати",
    seoDescription: "3D-печатная подставка для смартфона с удобным углом наклона.",
    images: [{ url: "/demo-products/generated/podstavka-dlya-smartfona.png", alt: "Подставка для смартфона" }]
  },
  {
    title: "Держатель для наушников",
    slug: "derzhatel-dlya-naushnikov",
    categorySlug: "aksessuary",
    shortDescription: "Настольный держатель для полноразмерных наушников.",
    description:
      "Держатель помогает организовать рабочее место и безопасно разместить наушники. Модель печатается из прочного пластика и доступна в нескольких цветах.",
    price: 820,
    mainImage: "/demo-products/generated/derzhatel-dlya-naushnikov.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Черный", "Графитовый", "Красный"],
    sizeOptions: ["Стандарт", "Усиленный"],
    printTimeHours: 4,
    inStock: true,
    seoTitle: "Держатель для наушников",
    seoDescription: "Настольный 3D-печатный держатель для наушников.",
    images: [{ url: "/demo-products/generated/derzhatel-dlya-naushnikov.png", alt: "Держатель для наушников" }]
  },
  {
    title: "Настольный органайзер для мелочей",
    slug: "nastolnyy-organayzer-dlya-melochey",
    categorySlug: "aksessuary",
    shortDescription: "Органайзер с секциями для канцелярии и небольших деталей.",
    description:
      "Модульный органайзер подходит для рабочего стола, мастерской или учебного места. Секции можно использовать для ручек, флешек, крепежа и мелких инструментов.",
    price: 970,
    mainImage: "/demo-products/generated/nastolnyy-organayzer-dlya-melochey.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Белый", "Черный", "Песочный"],
    sizeOptions: ["S", "M", "L"],
    printTimeHours: 5,
    inStock: true,
    seoTitle: "Настольный 3D-органайзер",
    seoDescription: "3D-печатный настольный органайзер для мелочей и канцелярии.",
    images: [{ url: "/demo-products/generated/nastolnyy-organayzer-dlya-melochey.png", alt: "Настольный органайзер для мелочей" }]
  },
  {
    title: "Макет корпуса пульта управления",
    slug: "maket-korpusa-pulta-upravleniya",
    categorySlug: "prototipy",
    shortDescription: "Прототип корпуса для проверки формы и расположения кнопок.",
    description:
      "Макет предназначен для предварительной оценки эргономики будущего изделия. Он помогает проверить габариты, форму хвата и расположение элементов управления.",
    price: 1680,
    mainImage: "/demo-products/generated/maket-korpusa-pulta-upravleniya.png",
    materialOptions: ["PLA", "PETG", "ABS"],
    colorOptions: ["Белый", "Серый", "Черный"],
    sizeOptions: ["120x60x30 мм", "160x80x35 мм"],
    printTimeHours: 7,
    inStock: true,
    isFeatured: true,
    seoTitle: "Макет корпуса пульта управления",
    seoDescription: "3D-печатный прототип корпуса пульта управления.",
    images: [{ url: "/demo-products/generated/maket-korpusa-pulta-upravleniya.png", alt: "Макет корпуса пульта управления" }]
  },
  {
    title: "Прототип крепления камеры",
    slug: "prototip-krepleniya-kamery",
    categorySlug: "prototipy",
    shortDescription: "Функциональный прототип крепления для небольшой камеры.",
    description:
      "Модель используется для проверки угла установки, толщины стенок и точек крепления. Подходит для демонстрации инженерного применения 3D-печати.",
    price: 1250,
    mainImage: "/demo-products/generated/prototip-krepleniya-kamery.png",
    materialOptions: ["PETG", "ABS"],
    colorOptions: ["Черный", "Серый"],
    sizeOptions: ["Компакт", "Усиленный"],
    printTimeHours: 5,
    inStock: true,
    seoTitle: "Прототип крепления камеры",
    seoDescription: "3D-печатный прототип крепления камеры для тестирования конструкции.",
    images: [{ url: "/demo-products/generated/prototip-krepleniya-kamery.png", alt: "Прототип крепления камеры" }]
  },
  {
    title: "Демонстрационный корпус платы",
    slug: "demonstracionnyy-korpus-platy",
    categorySlug: "prototipy",
    shortDescription: "Корпус для демонстрации электронной платы без комплекта электроники.",
    description:
      "Корпус имеет вентиляционные отверстия, крышку и места под крепеж. Он подходит для учебных и демонстрационных проектов с электронными компонентами.",
    price: 1430,
    mainImage: "/demo-products/generated/demonstracionnyy-korpus-platy.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Прозрачный", "Белый", "Графитовый"],
    sizeOptions: ["90x60x25 мм", "110x75x30 мм"],
    printTimeHours: 6,
    inStock: true,
    seoTitle: "Демонстрационный корпус платы",
    seoDescription: "3D-печатный корпус для демонстрации электронной платы.",
    images: [{ url: "/demo-products/generated/demonstracionnyy-korpus-platy.png", alt: "Демонстрационный корпус платы" }]
  },
  {
    title: "Интерьерная ваза Voronoi",
    slug: "interernaya-vaza-voronoi",
    categorySlug: "dekor",
    shortDescription: "Декоративная ваза с ажурной параметрической структурой.",
    description:
      "Ваза демонстрирует сложную геометрию, которую удобно изготавливать методом 3D-печати. Изделие предназначено для сухого декора и интерьерных композиций.",
    price: 1790,
    oldPrice: 1990,
    mainImage: "/demo-products/generated/interernaya-vaza-voronoi.png",
    materialOptions: ["PLA"],
    colorOptions: ["Белый", "Песочный", "Терракотовый"],
    sizeOptions: ["150 мм", "210 мм"],
    printTimeHours: 9,
    inStock: true,
    isFeatured: true,
    seoTitle: "Интерьерная ваза Voronoi",
    seoDescription: "3D-печатная интерьерная ваза с параметрическим узором Voronoi.",
    images: [{ url: "/demo-products/generated/interernaya-vaza-voronoi.png", alt: "Интерьерная ваза Voronoi" }]
  },
  {
    title: "Абажур с геометрическим рисунком",
    slug: "abazhur-s-geometricheskim-risunkom",
    categorySlug: "dekor",
    shortDescription: "Декоративный абажур для интерьерной подсветки.",
    description:
      "Изделие предназначено для декоративного рассеивания света. Геометрический рисунок показывает возможности 3D-печати при создании интерьерных предметов.",
    price: 2450,
    mainImage: "/demo-products/generated/abazhur-s-geometricheskim-risunkom.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Белый", "Молочный", "Песочный"],
    sizeOptions: ["180 мм", "240 мм"],
    printTimeHours: 12,
    inStock: true,
    seoTitle: "3D-печатный абажур",
    seoDescription: "Декоративный 3D-печатный абажур с геометрическим рисунком.",
    images: [{ url: "/demo-products/generated/abazhur-s-geometricheskim-risunkom.png", alt: "Абажур с геометрическим рисунком" }]
  },
  {
    title: "Рельефная карта района",
    slug: "relefnaya-karta-rayona",
    categorySlug: "dekor",
    shortDescription: "Декоративное панно с условным рельефом городской территории.",
    description:
      "Панно показывает, как можно использовать 3D-печать для создания сувенирных и презентационных макетов местности, районов и архитектурных объектов.",
    price: 2140,
    mainImage: "/demo-products/generated/relefnaya-karta-rayona.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Белый", "Серый", "Графитовый"],
    sizeOptions: ["200x200 мм", "300x300 мм"],
    printTimeHours: 10,
    inStock: true,
    seoTitle: "Рельефная 3D-карта района",
    seoDescription: "3D-печатное декоративное панно с рельефной картой района.",
    images: [{ url: "/demo-products/generated/relefnaya-karta-rayona.png", alt: "Рельефная карта района" }]
  },
  {
    title: "Ручка регулятора для оборудования",
    slug: "ruchka-regulyatora-dlya-oborudovaniya",
    categorySlug: "zapchasti",
    shortDescription: "Функциональная ручка для замены небольшой пластиковой детали.",
    description:
      "Деталь подходит для демонстрации восстановления небольших элементов оборудования. Геометрия предусматривает удобный хват и посадочное отверстие.",
    price: 410,
    mainImage: "/demo-products/generated/ruchka-regulyatora-dlya-oborudovaniya.png",
    materialOptions: ["PETG", "ABS"],
    colorOptions: ["Черный", "Серый", "Белый"],
    sizeOptions: ["Диаметр 25 мм", "Диаметр 35 мм"],
    printTimeHours: 2,
    inStock: true,
    seoTitle: "Ручка регулятора 3D-печати",
    seoDescription: "3D-печатная ручка регулятора для замены пластиковой детали.",
    images: [{ url: "/demo-products/generated/ruchka-regulyatora-dlya-oborudovaniya.png", alt: "Ручка регулятора для оборудования" }]
  },
  {
    title: "Клипса кабельного канала",
    slug: "klipsa-kabelnogo-kanala",
    categorySlug: "zapchasti",
    shortDescription: "Небольшая крепежная клипса для кабельного канала.",
    description:
      "Клипса используется как пример мелкой функциональной детали, которую удобно печатать небольшими партиями при отсутствии готовых аналогов.",
    price: 260,
    mainImage: "/demo-products/generated/klipsa-kabelnogo-kanala.png",
    materialOptions: ["PETG", "ABS", "Нейлон"],
    colorOptions: ["Белый", "Черный"],
    sizeOptions: ["10 шт.", "20 шт."],
    printTimeHours: 1,
    inStock: true,
    seoTitle: "Клипса кабельного канала",
    seoDescription: "3D-печатная клипса для кабельного канала и крепежных задач.",
    images: [{ url: "/demo-products/generated/klipsa-kabelnogo-kanala.png", alt: "Клипса кабельного канала" }]
  },
  {
    title: "Защитная крышка разъема",
    slug: "zashchitnaya-kryshka-razema",
    categorySlug: "zapchasti",
    shortDescription: "Защитная пластиковая крышка для разъема или технологического отверстия.",
    description:
      "Крышка помогает закрыть неиспользуемый разъем или отверстие на корпусе устройства. Изделие печатается быстро и может быть адаптировано под нужный размер.",
    price: 350,
    mainImage: "/demo-products/generated/zashchitnaya-kryshka-razema.png",
    materialOptions: ["PLA", "PETG", "TPU"],
    colorOptions: ["Черный", "Серый", "Красный"],
    sizeOptions: ["S", "M", "L"],
    printTimeHours: 2,
    inStock: true,
    seoTitle: "Защитная крышка разъема",
    seoDescription: "3D-печатная защитная крышка для разъема или отверстия.",
    images: [{ url: "/demo-products/generated/zashchitnaya-kryshka-razema.png", alt: "Защитная крышка разъема" }]
  },
  {
    title: "Фигурка Огненная ящерица",
    slug: "figurka-ognennaya-yashcherica",
    categorySlug: "figurki",
    shortDescription: "Подвижная ящерица с ярким красно-оранжевым градиентом.",
    description:
      "Артикулированная 3D-фигурка ящерицы с сегментированным корпусом, выразительными глазами и фактурой печатных слоев. Подходит как яркий сувенир, игрушка-антистресс или демонстрационный образец цветной 3D-печати.",
    price: 990,
    mainImage: "/demo-products/generated/figurka-ognennaya-yashcherica.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Огненный градиент", "Красный", "Оранжевый"],
    sizeOptions: ["18 см", "24 см"],
    printTimeHours: 6,
    inStock: true,
    isFeatured: true,
    seoTitle: "3D-фигурка Огненная ящерица",
    seoDescription: "Подвижная 3D-фигурка огненной ящерицы с красно-оранжевым градиентом.",
    images: [{ url: "/demo-products/generated/figurka-ognennaya-yashcherica.png", alt: "Фигурка Огненная ящерица" }]
  },
  {
    title: "Фигурка Кошки сфинксы",
    slug: "figurka-koshki-sfinksy",
    categorySlug: "figurki",
    shortDescription: "Пара подвижных сфинксов с крупными ушами и выразительными глазами.",
    description:
      "Набор из двух артикулированных 3D-фигурок сфинксов. Модели напечатаны с заметной фактурой слоев, имеют подвижные сегменты и хорошо смотрятся в витрине, на рабочем столе или в коллекции необычных животных.",
    price: 1490,
    mainImage: "/demo-products/generated/figurka-koshki-sfinksy.png",
    materialOptions: ["PLA", "PETG"],
    colorOptions: ["Черный и бежевый", "Черный", "Бежевый"],
    sizeOptions: ["Набор 2 шт."],
    printTimeHours: 8,
    inStock: true,
    seoTitle: "3D-фигурка Кошки сфинксы",
    seoDescription: "Набор из двух подвижных 3D-фигурок кошек сфинксов.",
    images: [{ url: "/demo-products/generated/figurka-koshki-sfinksy.png", alt: "Фигурка Кошки сфинксы" }]
  },
  {
    title: "Фигурка Шипастый дракон",
    slug: "figurka-shipastyy-drakon",
    categorySlug: "figurki",
    shortDescription: "Гибкий дракон с шипами и шелковым розово-зеленым переливом.",
    description:
      "Длинная подвижная фигура дракона с сегментированным телом, чешуйчатой фактурой и декоративными шипами. Градиентный пластик создает металлический перелив, поэтому модель выглядит эффектно как самостоятельный сувенир.",
    price: 1690,
    oldPrice: 1890,
    mainImage: "/demo-products/generated/figurka-shipastyy-drakon.png",
    materialOptions: ["PLA Silk", "PLA"],
    colorOptions: ["Розово-зеленый шелк", "Золотой", "Малахитовый"],
    sizeOptions: ["45 см", "60 см"],
    printTimeHours: 10,
    inStock: true,
    isFeatured: true,
    seoTitle: "3D-фигурка Шипастый дракон",
    seoDescription: "Гибкая 3D-фигурка шипастого дракона с градиентным шелковым пластиком.",
    images: [{ url: "/demo-products/generated/figurka-shipastyy-drakon.png", alt: "Фигурка Шипастый дракон" }]
  },
  {
    title: "Фигурка Зеленая лягушка",
    slug: "figurka-zelenaya-lyagushka",
    categorySlug: "figurki",
    shortDescription: "Подвижная древесная лягушка в зеленом бронзовом оттенке.",
    description:
      "Компактная артикулированная 3D-фигурка лягушки с крупными глазами, подвижными лапками и характерными присосками на пальцах. Хорошо подходит для подарка, коллекции или демонстрации мелкой детализации печати.",
    price: 890,
    mainImage: "/demo-products/generated/figurka-zelenaya-lyagushka.png",
    materialOptions: ["PLA", "PLA Silk"],
    colorOptions: ["Зелено-бронзовый", "Зеленый", "Бронзовый"],
    sizeOptions: ["8 см", "12 см"],
    printTimeHours: 5,
    inStock: true,
    seoTitle: "3D-фигурка Зеленая лягушка",
    seoDescription: "Подвижная 3D-фигурка зеленой лягушки с крупными глазами.",
    images: [{ url: "/demo-products/generated/figurka-zelenaya-lyagushka.png", alt: "Фигурка Зеленая лягушка" }]
  },
  {
    title: "Фигурка Синяя лягушка",
    slug: "figurka-sinyaya-lyagushka",
    categorySlug: "figurki",
    shortDescription: "Яркая подвижная лягушка с сине-фиолетовым переливом.",
    description:
      "Артикулированная 3D-фигурка лягушки в синем градиентном пластике с контрастными желтыми лапками. Модель небольшая, выразительная и подходит для витрины интернет-магазина, подарка или коллекции 3D-печатных животных.",
    price: 990,
    mainImage: "/demo-products/generated/figurka-sinyaya-lyagushka.png",
    materialOptions: ["PLA Silk", "PLA"],
    colorOptions: ["Сине-фиолетовый", "Синий", "Фиолетовый"],
    sizeOptions: ["8 см", "12 см"],
    printTimeHours: 5,
    inStock: true,
    seoTitle: "3D-фигурка Синяя лягушка",
    seoDescription: "Подвижная 3D-фигурка синей лягушки с яркими желтыми лапками.",
    images: [{ url: "/demo-products/generated/figurka-sinyaya-lyagushka.png", alt: "Фигурка Синяя лягушка" }]
  }
];

async function seedStaffUsers() {
  const seedUsers = [
    {
      ...adminUser,
      role: "ADMIN" as const
    },
    {
      ...managerUser,
      role: "MANAGER" as const
    }
  ];

  for (const user of seedUsers) {
    if (!user.password) {
      continue;
    }

    if (user.password.length < 16) {
      throw new Error("Staff seed passwords must contain at least 16 characters");
    }

    const existingUser = await prisma.user.findUnique({
      select: { role: true },
      where: { email: user.email }
    });

    if (existingUser && existingUser.role !== user.role) {
      throw new Error("Staff seed email already belongs to another role");
    }

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        passwordHash: hashPassword(user.password)
      },
      create: {
        email: user.email,
        name: user.name,
        passwordHash: hashPassword(user.password),
        role: user.role
      }
    });
  }
}

async function seedCategories() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: category,
      create: category
    });
  }
}

async function seedProducts() {
  for (const product of products) {
    const { categorySlug, images, ...productData } = product;

    const productImages = images.map((image, index) => ({
      ...image,
      sortOrder: index
    }));

    await prisma.product.upsert({
      where: { slug: productData.slug },
      update: {
        ...productData,
        category: { connect: { slug: categorySlug } },
        images: {
          deleteMany: {},
          create: productImages
        }
      },
      create: {
        ...productData,
        category: { connect: { slug: categorySlug } },
        images: {
          create: productImages
        }
      }
    });
  }
}

async function main() {
  await seedStaffUsers();
  await seedCategories();
  await seedProducts();

  console.log(
    `Seed completed: ${categories.length} categories, ${products.length} products, 2 staff users.`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
