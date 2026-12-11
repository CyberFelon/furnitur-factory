// Sample catalog data inserted by `npm run db:seed`. The database is the source of truth at runtime.
// Every translatable field is an object keyed by locale (see SUPPORTED_LOCALES in src/i18n/index.js);
// `en` is required, other locales fall back to it when missing.
// `images` are files in ./seed-images, copied into uploads for products that have no pictures yet.

// Two independent ways to browse the catalog: by the room a piece is for,
// and by what kind of furniture it is. A product fits one or more rooms and has exactly one type.
export const rooms = [
  { slug: 'living-room', icon: '🛋️', name: { en: 'Living Room', ru: 'Гостиная', hy: 'Հյուրասենյակ' } },
  { slug: 'bedroom', icon: '🛏️', name: { en: 'Bedroom', ru: 'Спальня', hy: 'Ննջասենյակ' } },
  { slug: 'guest-room', icon: '🧳', name: { en: 'Guest Room', ru: 'Гостевая комната', hy: 'Հյուրերի ննջասենյակ' } },
  { slug: 'kids-room', icon: '🧸', name: { en: 'Kids Room', ru: 'Детская', hy: 'Մանկական սենյակ' } },
  { slug: 'kitchen', icon: '🍳', name: { en: 'Kitchen', ru: 'Кухня', hy: 'Խոհանոց' } },
  { slug: 'dining-room', icon: '🍽️', name: { en: 'Dining Room', ru: 'Столовая', hy: 'Ճաշասենյակ' } },
  { slug: 'office', icon: '💼', name: { en: 'Office', ru: 'Кабинет', hy: 'Աշխատասենյակ' } },
  { slug: 'hallway', icon: '🚪', name: { en: 'Hallway', ru: 'Прихожая', hy: 'Նախասենյակ' } },
  { slug: 'bathroom', icon: '🛁', name: { en: 'Bathroom', ru: 'Ванная', hy: 'Լոգասենյակ' } },
];

export const furnitureTypes = [
  { slug: 'bed', icon: '🛏️', name: { en: 'Beds', ru: 'Кровати', hy: 'Մահճակալներ' } },
  { slug: 'sofa', icon: '🛋️', name: { en: 'Sofas', ru: 'Диваны', hy: 'Բազմոցներ' } },
  { slug: 'chair', icon: '🪑', name: { en: 'Chairs', ru: 'Стулья и кресла', hy: 'Աթոռներ' } },
  { slug: 'table', icon: '🍽️', name: { en: 'Tables', ru: 'Столы', hy: 'Սեղաններ' } },
  { slug: 'desk', icon: '🖥️', name: { en: 'Desks', ru: 'Письменные столы', hy: 'Գրասեղաններ' } },
  { slug: 'wardrobe', icon: '🚪', name: { en: 'Wardrobes', ru: 'Шкафы', hy: 'Զգեստապահարաններ' } },
  { slug: 'cabinet', icon: '🗄️', name: { en: 'Cabinets & Units', ru: 'Тумбы и шкафчики', hy: 'Պահարաններ և կոմոդներ' } },
  { slug: 'shelving', icon: '📚', name: { en: 'Shelving', ru: 'Стеллажи', hy: 'Դարակաշարեր' } },
];

export const products = [
  {
    slug: 'oak-dining-table',
    images: ['oak-dining-table.jpg'],
    type: 'table',
    rooms: ['kitchen', 'dining-room'],
    price: 1200,
    name: { en: 'Oak Dining Table', ru: 'Обеденный стол из дуба', hy: 'Կաղնե ճաշի սեղան' },
    material: { en: 'Solid oak', ru: 'Массив дуба', hy: 'Բնական կաղնեփայտ' },
    description: {
      en: 'Handcrafted solid oak dining table for six, finished with natural oil.',
      ru: 'Обеденный стол ручной работы из массива дуба на шесть персон, покрыт натуральным маслом.',
      hy: 'Ձեռագործ ճաշի սեղան բնական կաղնեփայտից՝ վեց հոգու համար, պատված բնական յուղով։',
    },
  },
  {
    slug: 'modular-sofa',
    images: ['modular-sofa.jpg'],
    type: 'sofa',
    rooms: ['living-room'],
    price: 1850,
    name: { en: 'Modular Sofa', ru: 'Модульный диван', hy: 'Մոդուլային բազմոց' },
    material: {
      en: 'Beech frame, linen upholstery',
      ru: 'Каркас из бука, льняная обивка',
      hy: 'Հաճարենու կմախք, կտավատե պաստառ',
    },
    description: {
      en: 'Three-seat modular sofa that can be rearranged to fit any living space.',
      ru: 'Трёхместный модульный диван, который можно переставить под любое пространство.',
      hy: 'Եռատեղանի մոդուլային բազմոց, որը կարելի է վերադասավորել ցանկացած տարածքի համար։',
    },
  },
  {
    slug: 'walnut-bed-frame',
    images: ['walnut-bed-frame.jpg'],
    type: 'bed',
    rooms: ['bedroom', 'guest-room'],
    price: 1450,
    name: { en: 'Walnut Bed Frame', ru: 'Кровать из ореха', hy: 'Ընկուզենու մահճակալ' },
    material: { en: 'American walnut', ru: 'Американский орех', hy: 'Ամերիկյան ընկուզենի' },
    description: {
      en: 'Queen-size bed frame with a low-profile headboard and hidden storage.',
      ru: 'Двуспальная кровать с низким изголовьем и скрытым местом для хранения.',
      hy: 'Երկտեղանի մահճակալ՝ ցածր գլխատախտակով և թաքնված պահոցով։',
    },
  },
  {
    slug: 'ergonomic-work-desk',
    images: ['ergonomic-work-desk.jpg'],
    type: 'desk',
    rooms: ['office', 'kids-room'],
    price: 780,
    name: { en: 'Ergonomic Work Desk', ru: 'Эргономичный рабочий стол', hy: 'Էրգոնոմիկ գրասեղան' },
    material: {
      en: 'Birch plywood, steel legs',
      ru: 'Берёзовая фанера, стальные ножки',
      hy: 'Կեչու նրբատախտակ, պողպատե ոտքեր',
    },
    description: {
      en: 'Height-adjustable desk with cable management, made to order in any size.',
      ru: 'Регулируемый по высоте стол с кабель-каналом, изготавливается на заказ любого размера.',
      hy: 'Բարձրությամբ կարգավորվող գրասեղան՝ մալուխների կազմակերպմամբ, պատրաստվում է պատվերով ցանկացած չափսի։',
    },
  },
  {
    slug: 'built-in-wardrobe',
    type: 'wardrobe',
    rooms: ['bedroom', 'guest-room', 'hallway'],
    price: 2400,
    name: { en: 'Built-in Wardrobe', ru: 'Встроенный шкаф', hy: 'Ներկառուցված զգեստապահարան' },
    material: { en: 'MDF with oak veneer', ru: 'МДФ с дубовым шпоном', hy: 'ՄԴՖ՝ կաղնու երեսպատմամբ' },
    description: {
      en: 'Custom-measured wardrobe with sliding doors and configurable interior.',
      ru: 'Шкаф по индивидуальным размерам с раздвижными дверями и настраиваемым наполнением.',
      hy: 'Անհատական չափսերով զգեստապահարան՝ սահող դռներով և կարգավորելի ներքին հարդարանքով։',
    },
  },
  {
    slug: 'tv-media-unit',
    type: 'cabinet',
    rooms: ['living-room'],
    price: 650,
    name: { en: 'TV Media Unit', ru: 'Тумба под ТВ', hy: 'Հեռուստացույցի պահարան' },
    material: { en: 'Ash wood', ru: 'Ясень', hy: 'Հացենի' },
    description: {
      en: 'Low media console with push-to-open drawers and open shelving.',
      ru: 'Низкая тумба с ящиками, открывающимися нажатием, и открытыми полками.',
      hy: 'Ցածր պահարան՝ հպումով բացվող քաշովի արկղերով և բաց դարակներով։',
    },
  },
  {
    slug: 'oak-dining-chair',
    images: ['oak-dining-chair.jpg'],
    type: 'chair',
    rooms: ['kitchen', 'dining-room'],
    price: 240,
    name: { en: 'Oak Dining Chair', ru: 'Обеденный стул из дуба', hy: 'Կաղնե ճաշի աթոռ' },
    material: {
      en: 'Solid oak, wool seat pad',
      ru: 'Массив дуба, шерстяная подушка',
      hy: 'Բնական կաղնեփայտ, բրդյա նստատեղ',
    },
    description: {
      en: 'Sturdy spindle-back chair made to match our dining tables.',
      ru: 'Прочный стул с решётчатой спинкой, выполненный в пару к нашим обеденным столам.',
      hy: 'Ամուր աթոռ՝ ճաղավոր թիկնակով, պատրաստված մեր ճաշի սեղաններին համապատասխան։',
    },
  },
  {
    slug: 'guest-sofa-bed',
    images: ['guest-sofa-bed.jpg'],
    type: 'sofa',
    rooms: ['guest-room', 'living-room'],
    price: 1300,
    name: { en: 'Guest Sofa Bed', ru: 'Диван-кровать для гостей', hy: 'Ծալովի բազմոց հյուրերի համար' },
    material: {
      en: 'Pine frame, cotton upholstery',
      ru: 'Каркас из сосны, хлопковая обивка',
      hy: 'Սոճու կմախք, բամբակյա պաստառ',
    },
    description: {
      en: 'Two-seat sofa that unfolds into a full-size bed in seconds.',
      ru: 'Двухместный диван, который за секунды раскладывается в полноценную кровать.',
      hy: 'Երկտեղանի բազմոց, որը վայրկյանների ընթացքում բացվում է լիարժեք մահճակալի։',
    },
  },
  {
    slug: 'kids-bunk-bed',
    type: 'bed',
    rooms: ['kids-room'],
    price: 990,
    name: { en: 'Kids Bunk Bed', ru: 'Детская двухъярусная кровать', hy: 'Մանկական երկհարկանի մահճակալ' },
    material: {
      en: 'Solid pine, non-toxic paint',
      ru: 'Массив сосны, нетоксичная краска',
      hy: 'Բնական սոճի, ոչ թունավոր ներկ',
    },
    description: {
      en: 'Space-saving bunk bed with safety rails and built-in storage steps.',
      ru: 'Компактная двухъярусная кровать с защитными бортиками и лестницей с ящиками для хранения.',
      hy: 'Տարածք խնայող երկհարկանի մահճակալ՝ պաշտպանիչ բազրիքներով և պահոցներով աստիճաններով։',
    },
  },
  {
    slug: 'ash-bookshelf',
    images: ['ash-bookshelf.jpg'],
    type: 'shelving',
    rooms: ['living-room', 'office', 'kids-room'],
    price: 560,
    name: { en: 'Ash Bookshelf', ru: 'Книжный стеллаж из ясеня', hy: 'Հացենու գրադարակ' },
    material: { en: 'Ash wood', ru: 'Ясень', hy: 'Հացենի' },
    description: {
      en: 'Open bookshelf with adjustable shelves, built to your wall width.',
      ru: 'Открытый стеллаж с регулируемыми полками, изготавливается по ширине вашей стены.',
      hy: 'Բաց գրադարակ՝ կարգավորելի դարակներով, պատրաստվում է ձեր պատի լայնությամբ։',
    },
  },
  {
    slug: 'office-task-chair',
    type: 'chair',
    rooms: ['office'],
    price: 420,
    name: { en: 'Office Task Chair', ru: 'Офисное кресло', hy: 'Գրասենյակային աթոռ' },
    material: { en: 'Beech, mesh back', ru: 'Бук, сетчатая спинка', hy: 'Հաճարենի, ցանցավոր թիկնակ' },
    description: {
      en: 'Comfortable swivel chair with a wooden base and breathable back.',
      ru: 'Удобное вращающееся кресло с деревянным основанием и дышащей спинкой.',
      hy: 'Հարմարավետ պտտվող աթոռ՝ փայտե հիմքով և օդաթափանց թիկնակով։',
    },
  },
  {
    slug: 'shaker-kitchen-cabinets',
    type: 'cabinet',
    rooms: ['kitchen'],
    price: 5200,
    name: {
      en: 'Shaker Kitchen Cabinets',
      ru: 'Кухонный гарнитур в стиле шейкер',
      hy: 'Շեյքեր ոճի խոհանոցային կահույք',
    },
    material: {
      en: 'Painted MDF, oak worktop',
      ru: 'Окрашенный МДФ, дубовая столешница',
      hy: 'Ներկված ՄԴՖ, կաղնե աշխատասեղան',
    },
    description: {
      en: 'Full kitchen cabinet set in shaker style, designed around your layout.',
      ru: 'Полный кухонный гарнитур в стиле шейкер, спроектированный под планировку вашей кухни.',
      hy: 'Խոհանոցային պահարանների ամբողջական հավաքածու շեյքեր ոճով՝ նախագծված ձեր խոհանոցի հատակագծով։',
    },
  },
  {
    slug: 'hallway-shoe-cabinet',
    type: 'cabinet',
    rooms: ['hallway'],
    price: 380,
    name: { en: 'Hallway Shoe Cabinet', ru: 'Обувница для прихожей', hy: 'Կոշիկի պահարան նախասենյակի համար' },
    material: { en: 'Oak veneer', ru: 'Дубовый шпон', hy: 'Կաղնու երեսպատում' },
    description: {
      en: 'Slim tilt-out shoe cabinet with a bench top for narrow hallways.',
      ru: 'Узкая обувница с откидными секциями и сиденьем сверху для узких прихожих.',
      hy: 'Նեղ կոշիկի պահարան՝ թեքվող բաժիններով և վերևում նստատեղով՝ նեղ նախասենյակների համար։',
    },
  },
  {
    slug: 'bathroom-vanity-unit',
    type: 'cabinet',
    rooms: ['bathroom'],
    price: 890,
    name: { en: 'Bathroom Vanity Unit', ru: 'Тумба под раковину', hy: 'Լվացարանի պահարան' },
    material: {
      en: 'Moisture-resistant oak veneer',
      ru: 'Влагостойкий дубовый шпон',
      hy: 'Խոնավադիմացկուն կաղնու երեսպատում',
    },
    description: {
      en: 'Wall-hung vanity with soft-close drawers, sized to your basin.',
      ru: 'Подвесная тумба с ящиками с доводчиками, изготавливается под размер вашей раковины.',
      hy: 'Կախովի պահարան՝ սահուն փակվող արկղերով, պատրաստվում է ձեր լվացարանի չափսով։',
    },
  },
  {
    slug: 'walnut-coffee-table',
    type: 'table',
    rooms: ['living-room'],
    price: 520,
    name: { en: 'Walnut Coffee Table', ru: 'Журнальный столик из ореха', hy: 'Ընկուզենու սուրճի սեղան' },
    material: { en: 'American walnut', ru: 'Американский орех', hy: 'Ամերիկյան ընկուզենի' },
    description: {
      en: 'Low coffee table with rounded corners and a lower storage shelf.',
      ru: 'Низкий журнальный столик с закруглёнными углами и нижней полкой для хранения.',
      hy: 'Ցածր սուրճի սեղան՝ կլորացված անկյուններով և ներքևի դարակով։',
    },
  },
];

// Placeholder color / finish catalog for customer projects — replace with the real supplier catalog.
// `family` is one of COLOR_FAMILIES in src/projects.js.
export const colors = [
  { code: 'WD-101', hex: '#C8A165', family: 'wood', name: { en: 'Natural Oak', ru: 'Натуральный дуб', hy: 'Բնական կաղնի' } },
  { code: 'WD-102', hex: '#7E5E43', family: 'wood', name: { en: 'Smoked Oak', ru: 'Копчёный дуб', hy: 'Ապխտած կաղնի' } },
  { code: 'WD-103', hex: '#5C4033', family: 'wood', name: { en: 'American Walnut', ru: 'Американский орех', hy: 'Ամերիկյան ընկուզենի' } },
  { code: 'WD-104', hex: '#3B2A20', family: 'wood', name: { en: 'Wenge', ru: 'Венге', hy: 'Վենգե' } },
  { code: 'WD-105', hex: '#D9C9AE', family: 'wood', name: { en: 'Bleached Ash', ru: 'Белёный ясень', hy: 'Սպիտակեցված հացենի' } },
  { code: 'SL-201', hex: '#F4F2EE', family: 'solid', name: { en: 'Pure White', ru: 'Чистый белый', hy: 'Մաքուր սպիտակ' } },
  { code: 'SL-202', hex: '#D8CBB8', family: 'solid', name: { en: 'Cashmere', ru: 'Кашемир', hy: 'Կաշմիր' } },
  { code: 'SL-203', hex: '#9CA38B', family: 'solid', name: { en: 'Sage Green', ru: 'Шалфей', hy: 'Եղեսպակագույն կանաչ' } },
  { code: 'SL-204', hex: '#3A3B3C', family: 'solid', name: { en: 'Graphite', ru: 'Графит', hy: 'Գրաֆիտ' } },
  { code: 'SL-205', hex: '#1F2A44', family: 'solid', name: { en: 'Midnight Blue', ru: 'Полночный синий', hy: 'Կեսգիշերային կապույտ' } },
  { code: 'ST-301', hex: '#E6E4DF', family: 'stone', name: { en: 'Carrara Marble', ru: 'Мрамор Каррара', hy: 'Կարարա մարմար' } },
  { code: 'ST-302', hex: '#1E1E1F', family: 'stone', name: { en: 'Nero Marquina', ru: 'Неро Маркина', hy: 'Ներո Մարկինա' } },
  { code: 'FB-401', hex: '#D6C7A9', family: 'fabric', name: { en: 'Linen Beige', ru: 'Льняной бежевый', hy: 'Կտավե բեժ' } },
  { code: 'FB-402', hex: '#B5603F', family: 'fabric', name: { en: 'Terracotta Velvet', ru: 'Терракотовый бархат', hy: 'Թերակոտա թավիշ' } },
  { code: 'MT-501', hex: '#B08D57', family: 'metal', name: { en: 'Brushed Brass', ru: 'Шлифованная латунь', hy: 'Հղկված արույր' } },
  { code: 'MT-502', hex: '#1C1C1C', family: 'metal', name: { en: 'Matte Black', ru: 'Матовый чёрный', hy: 'Փայլատ սև' } },
];
