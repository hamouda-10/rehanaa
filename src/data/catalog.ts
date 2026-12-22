export type FamilyKey = "floral" | "woody" | "citrus" | "oils";
export type CategoryKey = "new" | "gifts" | "floral" | "woody" | "citrus" | "oils";
export type BottleSize = 30 | 50 | 100;

export const SHEETS = {
  b1: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141717_255998d1-bca5-4f3c-b1e6-95251e4dc5e6.png&w=1360&q=85",
  b2: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141720_75731872-b218-4c50-aaff-e91b78d67509.png&w=1360&q=85",
  b3: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141722_2791536f-8ab6-4cf0-8e6b-d91bdc94f79d.png&w=1360&q=85",
  i1: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141945_59aa5714-813c-4675-bab5-bee200936477.png&w=1360&q=85",
  i2: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141948_cec2bc09-deaa-4e0e-901e-13a9dbf0d85d.png&w=1360&q=85",
  i3: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141951_ca31af0a-4cdf-4337-aa63-c2069adc9218.png&w=1360&q=85",
  hero: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261222_141725_b00649df-57c0-4de1-9c2b-13bad80bf7b2.png&w=1360&q=85",
} as const;

export type SheetName = "b1" | "b2" | "b3";
export type IngredientSheetName = "i1" | "i2" | "i3";

export interface Product {
  id: number;
  name: string;
  shortName: string;
  family: FamilyKey;
  familyLabel: string;
  price: number; // Base price in EGP for 50 ml
  concentration: string;
  tags: string[];
  notes: string[];
  copy: string[];
  bottleSheet: SheetName;
  ingredientSheet: IngredientSheetName;
  cell: 0 | 1 | 2 | 3;
  zoom: number;
  shiftX: number;
  shiftY: number;
  usesHero?: boolean;
  isNew?: boolean;
  isGift?: boolean;
  editionNote?: string;
}

export interface CategoryDef {
  key: CategoryKey;
  label: string;
  leftProductId: number;
  rightProductId: number;
  subFilters: string[];
}

export const FAMILY_LABELS: Record<FamilyKey, string> = {
  floral: "زهري",
  woody: "خشبي",
  citrus: "حمضي",
  oils: "زيوت",
};

export const CATEGORIES: CategoryDef[] = [
  {
    key: "new",
    label: "وصل حديثاً",
    leftProductId: 2,
    rightProductId: 6,
    subFilters: ["سوسن", "بنفسج", "تين", "ليمون"],
  },
  {
    key: "gifts",
    label: "هدايا",
    leftProductId: 4,
    rightProductId: 5,
    subFilters: ["تين", "فاوانيا", "ورد", "فانيليا"],
  },
  {
    key: "floral",
    label: "زهري",
    leftProductId: 0,
    rightProductId: 1,
    subFilters: ["ورد", "سوسن", "فاوانيا", "بنفسج"],
  },
  {
    key: "woody",
    label: "خشبي",
    leftProductId: 7,
    rightProductId: 8,
    subFilters: ["أرز", "نجيل الهند", "صندل", "عود"],
  },
  {
    key: "citrus",
    label: "حمضي",
    leftProductId: 3,
    rightProductId: 9,
    subFilters: ["برتقال", "ليمون", "نيرولي", "برغموت"],
  },
  {
    key: "oils",
    label: "زيوت",
    leftProductId: 10,
    rightProductId: 11,
    subFilters: ["نيرولي", "فانيليا", "ورد", "مسك"],
  },
];

export const SMALL_SWITCHER_IDS = [4, 0, 2, 3, 5];

export const PRODUCTS: Product[] = [
  // Core 12 bottles faithfully matching the sprite sheet cells
  {
    id: 0,
    name: "ورد الحديقة والمسك البارد",
    shortName: "ورد الحديقة",
    family: "floral",
    familyLabel: "زهري",
    price: 2650,
    concentration: "أو دو برفان",
    tags: ["ورد", "مسك"],
    notes: ["ورد صافي", "مسك شاحب", "كمثرى خضراء"],
    copy: [
      "وردة صباحية صافية،",
      "لا تزال باردة من ندى الليل،",
      "تستريح فوق مسك ناعم",
      "ولمسة كمثرى خضراء هادئة.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 0,
    zoom: 1.2,
    shiftX: 0,
    shiftY: -0.03,
    isGift: true,
  },
  {
    id: 1,
    name: "أرز مشقوق وعنبر جاف",
    shortName: "أرز مشقوق",
    family: "woody",
    familyLabel: "خشبي",
    price: 3450,
    concentration: "أو دو برفان",
    tags: ["أرز", "عنبر"],
    notes: ["خشب الأرز", "عنبر دافئ", "راتنج طبيعي"],
    copy: [
      "خشب أرز جاف شُقّ للتو،",
      "يدفئه عنبر بطيء الاشتعال",
      "وخيط دقيق من الراتنج",
      "يبقى على البشرة حتى المساء.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 1,
    zoom: 1.1,
    shiftX: 0,
    shiftY: -0.01,
  },
  {
    id: 2,
    name: "سوسن الغسق والأردواز",
    shortName: "سوسن الغسق",
    family: "floral",
    familyLabel: "زهري",
    price: 2950,
    concentration: "أو دو برفان",
    tags: ["سوسن"],
    notes: ["سوسن مطحون", "حجر رطب", "دخان خفيف"],
    copy: [
      "بودرة السوسن عند الغسق",
      "فوق لوح حجر بارد رطب،",
      "مع خيط دخان خافت",
      "يحفظ له سكونه وأناقته.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 2,
    zoom: 1.2,
    shiftX: 0.02,
    shiftY: -0.03,
    isNew: true,
  },
  {
    id: 3,
    name: "برتقال مر وعسل دافئ",
    shortName: "برتقال مر",
    family: "citrus",
    familyLabel: "حمضي",
    price: 2400,
    concentration: "أو دو برفان",
    tags: ["برتقال"],
    notes: ["قشر برتقال مر", "عسل ناعم", "قرنفل خفيف"],
    copy: [
      "قشر البرتقال المر،",
      "مشرق وحيوي في الساعة الأولى،",
      "ثم يهدأ تدريجياً ويستدير",
      "بدفء العسل ولمسة قرنفل.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 3,
    zoom: 1.2,
    shiftX: 0,
    shiftY: -0.02,
  },
  {
    id: 4,
    name: "تين ناضج وأرز دافئ",
    shortName: "تين وأرز",
    family: "floral",
    familyLabel: "زهري",
    price: 3200,
    concentration: "أو دو برفان",
    tags: ["تين", "ورد", "أرز"],
    notes: ["تين ناضج", "خشب الأرز", "ورد هادئ"],
    copy: [
      "عطر زهري عميق ومتوازن،",
      "يذوب فيه التين المشمس",
      "داخل دفء خشب الأرز،",
      "وتلطفه وردة ساكنة ناعمة.",
    ],
    bottleSheet: "b2",
    ingredientSheet: "i2",
    cell: 0,
    zoom: 1.2,
    shiftX: 0,
    shiftY: -0.02,
    usesHero: true,
    isNew: true,
    isGift: true,
  },
  {
    id: 5,
    name: "فاوانيا ناعمة وملح وردي",
    shortName: "فاوانيا وملح",
    family: "floral",
    familyLabel: "زهري",
    price: 2800,
    concentration: "أو دو برفان",
    tags: ["فاوانيا"],
    notes: ["بتلات فاوانيا", "ملح بحري", "ليتشي خفيف"],
    copy: [
      "بتلات الفاوانيا الممتلئة",
      "ترفعها رشة ملح ناعمة،",
      "حلوة عند الأطراف فقط",
      "ونقية حتى آخر قطرة.",
    ],
    bottleSheet: "b2",
    ingredientSheet: "i2",
    cell: 1,
    zoom: 1.2,
    shiftX: -0.02,
    shiftY: -0.02,
    isGift: true,
  },
  {
    id: 6,
    name: "بنفسج بري وحجر رطب",
    shortName: "بنفسج بري",
    family: "floral",
    familyLabel: "زهري",
    price: 3550,
    concentration: "أو دو برفان",
    tags: ["بنفسج"],
    notes: ["بنفسج بري", "حجر بارد", "طحلب داكن"],
    copy: [
      "بنفسج بري بعد المطر،",
      "ينمو قريباً من الحجر الرطب،",
      "مع طحلب داكن في القاع",
      "وهواء جبل بارد في الأعلى.",
    ],
    bottleSheet: "b2",
    ingredientSheet: "i2",
    cell: 2,
    zoom: 1.2,
    shiftX: 0,
    shiftY: -0.02,
    isNew: true,
  },
  {
    id: 7,
    name: "صندل دافئ وحليب ناعم",
    shortName: "صندل وحليب",
    family: "woody",
    familyLabel: "خشبي",
    price: 3300,
    concentration: "أو دو برفان",
    tags: ["صندل"],
    notes: ["خشب الصندل", "حليب دافئ", "حبوب تونكا"],
    copy: [
      "صندل كريمي ناعم،",
      "ممزوج في دفء الحليب الهادئ",
      "مع ذرة من حبوب التونكا.",
      "عطر قريب جداً من البشرة.",
    ],
    bottleSheet: "b2",
    ingredientSheet: "i2",
    cell: 3,
    zoom: 1.2,
    shiftX: 0.03,
    shiftY: -0.02,
  },
  {
    id: 8,
    name: "نجيل الهند المدخن والأرض",
    shortName: "نجيل الهند",
    family: "woody",
    familyLabel: "خشبي",
    price: 3100,
    concentration: "أو دو برفان",
    tags: ["نجيل الهند"],
    notes: ["نجيل الهند", "تراب جاف", "فلفل أسود"],
    copy: [
      "جذور قُطفت من أرض جافة،",
      "ودُخّنت فوق نار هادئة،",
      "واختتمت برشة فلفل ناعمة.",
      "عميق لكنه لا يثقل أبداً.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 0,
    zoom: 1.16,
    shiftX: 0.02,
    shiftY: -0.06,
  },
  {
    id: 9,
    name: "بستان الليمون ونسيم البحر",
    shortName: "ليمون وبحر",
    family: "citrus",
    familyLabel: "حمضي",
    price: 2550,
    concentration: "أو دو برفان",
    tags: ["ليمون"],
    notes: ["ليمون طازج", "هواء مالح", "زعتر بري"],
    copy: [
      "بستان ليمون عند الظهيرة،",
      "والبحر يلوح من خلفه مباشرة.",
      "قشر حاد، هواء مالح،",
      "ولمسة خفيفة من الزعتر.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 1,
    zoom: 1.2,
    shiftX: 0.02,
    shiftY: -0.04,
    isNew: true,
  },
  {
    id: 10,
    name: "زيت زهر البرتقال واللوز",
    shortName: "زيت نيرولي",
    family: "oils",
    familyLabel: "زيوت",
    price: 1950,
    concentration: "زيت عطري للجسم",
    tags: ["نيرولي"],
    notes: ["زهر نيرولي", "زيت اللوز", "شاي أبيض"],
    copy: [
      "أزهار نيرولي بيضاء",
      "مكبوحة داخل زيت لوز نقي.",
      "دفّئه قليلاً بين راحتيك",
      "ثم اتركه يستقر بهدوء.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 2,
    zoom: 1.16,
    shiftX: 0.04,
    shiftY: 0,
  },
  {
    id: 11,
    name: "زيت الفانيليا السوداء والحرير",
    shortName: "زيت فانيليا",
    family: "oils",
    familyLabel: "زيوت",
    price: 2200,
    concentration: "زيت عطري جاف",
    tags: ["فانيليا"],
    notes: ["فانيليا سوداء", "مسك حريري", "أخشاب دافئة"],
    copy: [
      "قرون فانيليا سوداء",
      "نُقعت تسعين يوماً كاملة",
      "في زيت جاف وخفيف",
      "يترك ملمساً يشبه الحرير.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 3,
    zoom: 1.2,
    shiftX: -0.02,
    shiftY: -0.05,
    isGift: true,
  },

  // Extended catalog so shoppers can browse & purchase multiple products of the same type
  {
    id: 12,
    name: "ورد دمشقي وخشب العود",
    shortName: "ورد ودمشقي",
    family: "floral",
    familyLabel: "زهري",
    price: 3850,
    concentration: "إكستريت دو برفان",
    tags: ["ورد", "عود"],
    notes: ["ورد دمشقي", "عود ناعم", "زعفران"],
    copy: [
      "وردة دمشقية كثيفة القوام",
      "تتفتح على خيط عود صافي،",
      "مع دفء زعفران معتدل",
      "يدوم طوال سهرات الشتاء.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 0,
    zoom: 1.28,
    shiftX: -0.02,
    shiftY: -0.04,
    isGift: true,
    editionNote: "إصدار مركز",
  },
  {
    id: 13,
    name: "عود أبيض وراتنج هادئ",
    shortName: "عود أبيض",
    family: "woody",
    familyLabel: "خشبي",
    price: 4200,
    concentration: "إكستريت دو برفان",
    tags: ["عود", "أرز"],
    notes: ["عود أبيض", "أرز أطلسي", "لبان عُماني"],
    copy: [
      "عود أبيض مهذّب وناعم",
      "لا يصرخ بل يهمس بهدوء،",
      "يدعمه أرز أطلسي جاف",
      "ورشة لبان عُماني صافي.",
    ],
    bottleSheet: "b2",
    ingredientSheet: "i2",
    cell: 3,
    zoom: 1.27,
    shiftX: 0.01,
    shiftY: -0.03,
    isNew: true,
    editionNote: "إصدار محدود",
  },
  {
    id: 14,
    name: "أرز أطلسي وتبغ أشقر",
    shortName: "أرز وتبغ",
    family: "woody",
    familyLabel: "خشبي",
    price: 3650,
    concentration: "أو دو برفان",
    tags: ["أرز", "صندل"],
    notes: ["أرز أطلسي", "أوراق تبغ", "صندل كريمي"],
    copy: [
      "أوراق تبغ مجففة بالشمس",
      "تعانق خشب الأرز الدافئ،",
      "وترتاح على قاعدة صندل",
      "تمنح العطر وقاراً هادئاً.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 1,
    zoom: 1.22,
    shiftX: 0.02,
    shiftY: -0.02,
    editionNote: "مناسب للمساء",
  },
  {
    id: 15,
    name: "برغموت الصيف وشاي أخضر",
    shortName: "برغموت وشاي",
    family: "citrus",
    familyLabel: "حمضي",
    price: 2350,
    concentration: "أو دو برفان",
    tags: ["برغموت", "ليمون"],
    notes: ["برغموت إيطالي", "شاي أخضر", "نيرولي"],
    copy: [
      "إشراقة برغموت صباحي بارد",
      "تمتزج بورق الشاي الأخضر،",
      "لإحساس نظافة منعش",
      "يناسب أجواء الصيف الطويل.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 1,
    zoom: 1.26,
    shiftX: -0.01,
    shiftY: -0.04,
    isNew: true,
    editionNote: "خفيف يومي",
  },
  {
    id: 16,
    name: "يوسفي أخضر وزهر البرتقال",
    shortName: "يوسفي ونيرولي",
    family: "citrus",
    familyLabel: "حمضي",
    price: 2500,
    concentration: "أو دو برفان",
    tags: ["برتقال", "نيرولي", "برغموت"],
    notes: ["يوسفي أخضر", "زهر البرتقال", "مسك أبيض"],
    copy: [
      "عصير يوسفي أخضر طازج",
      "تتبعه نعومة زهر البرتقال،",
      "مع نهاية مسك نظيف",
      "يجعله رفيقاً لكل صباح.",
    ],
    bottleSheet: "b1",
    ingredientSheet: "i1",
    cell: 3,
    zoom: 1.28,
    shiftX: 0.01,
    shiftY: -0.03,
    editionNote: "الأكثر مبيعاً",
  },
  {
    id: 17,
    name: "زيت المسك الأبيض والصندل",
    shortName: "زيت مسك",
    family: "oils",
    familyLabel: "زيوت",
    price: 1850,
    concentration: "زيت عطري مركز",
    tags: ["مسك", "صندل"],
    notes: ["مسك أبيض", "صندل ناعم", "بودرة قزحية"],
    copy: [
      "قطرة مسك أبيض صافية",
      "تندمج بدفء البشرة فوراً،",
      "تغلفها همسة صندل ناعم",
      "ترافقك لساعات طويلة.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 2,
    zoom: 1.24,
    shiftX: 0.02,
    shiftY: -0.02,
    editionNote: "خالٍ من الكحول",
  },
  {
    id: 18,
    name: "زيت الورد والعنبر الذهبي",
    shortName: "زيت ورد",
    family: "oils",
    familyLabel: "زيوت",
    price: 2350,
    concentration: "زيت عطري فاخر",
    tags: ["ورد", "فانيليا"],
    notes: ["روح الورد", "عنبر ذهبي", "فانيليا"],
    copy: [
      "خلاصة الورد الطبيعي",
      "معتّقة مع العنبر الذهبي",
      "ولمسة فانيليا هادئة",
      "تُوضع على نقاط النبض.",
    ],
    bottleSheet: "b3",
    ingredientSheet: "i3",
    cell: 3,
    zoom: 1.28,
    shiftX: -0.01,
    shiftY: -0.06,
    isGift: true,
    editionNote: "خالٍ من الكحول",
  },
  {
    id: 19,
    name: "ياسمين الفجر وبتلات بيضاء",
    shortName: "ياسمين الفجر",
    family: "floral",
    familyLabel: "زهري",
    price: 2750,
    concentration: "أو دو برفان",
    tags: ["فاوانيا", "ورد", "مسك"],
    notes: ["ياسمين بلدي", "بتلات فاوانيا", "مسك نقي"],
    copy: [
      "ياسمين مصري قُطف عند الفجر",
      "قبل أن تشتد شمس النهار،",
      "ممزوج ببتلات ناعمة ومسك",
      "لرائحة أنيقة وهادئة.",
    ],
    bottleSheet: "b2",
    ingredientSheet: "i2",
    cell: 1,
    zoom: 1.27,
    shiftX: -0.01,
    shiftY: -0.03,
    editionNote: "حصاد مصري",
  },
];

export interface Governorate {
  name: string;
  fee: number;
  eta: string;
}

export const FREE_SHIPPING_THRESHOLD = 5000;

export const EGYPT_GOVERNORATES: Governorate[] = [
  { name: "القاهرة", fee: 70, eta: "١–٢ يوم عمل" },
  { name: "الجيزة", fee: 70, eta: "١–٢ يوم عمل" },
  { name: "الإسكندرية", fee: 85, eta: "٢–٣ أيام عمل" },
  { name: "القليوبية", fee: 80, eta: "٢–٣ أيام عمل" },
  { name: "الدقهلية", fee: 95, eta: "٢–٤ أيام عمل" },
  { name: "الشرقية", fee: 95, eta: "٢–٤ أيام عمل" },
  { name: "الغربية", fee: 95, eta: "٢–٤ أيام عمل" },
  { name: "المنوفية", fee: 95, eta: "٢–٤ أيام عمل" },
  { name: "بورسعيد والإسماعيلية والسويس", fee: 95, eta: "٢–٤ أيام عمل" },
  { name: "البحيرة وكفر الشيخ ودمياط", fee: 95, eta: "٣–٤ أيام عمل" },
  { name: "الفيوم وبني سويف والمنيا", fee: 105, eta: "٣–٤ أيام عمل" },
  { name: "أسيوط وسوهاج وقنا", fee: 110, eta: "٣–٥ أيام عمل" },
  { name: "الأقصر وأسوان", fee: 115, eta: "٣–٥ أيام عمل" },
  { name: "البحر الأحمر وشرم الشيخ", fee: 120, eta: "٣–٥ أيام عمل" },
];

export type PaymentMethodId = "cod" | "instapay" | "wallet" | "card" | "installments";

export interface PaymentMethodDef {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
}

export const PAYMENT_METHODS: PaymentMethodDef[] = [
  {
    id: "cod",
    title: "الدفع عند الاستلام",
    subtitle: "نقداً للمندوب بعد معاينة الشحنة",
  },
  {
    id: "instapay",
    title: "إنستاباي",
    subtitle: "تحويل فوري على عنوان rayhana@instapay",
  },
  {
    id: "wallet",
    title: "المحافظ الإلكترونية",
    subtitle: "فودافون كاش، أورنج كاش، إي آند كاش، WE Pay",
  },
  {
    id: "card",
    title: "بطاقة بنكية أو ميزة",
    subtitle: "فيزا، ماستركارد، بطاقات ميزة المحلية",
  },
  {
    id: "installments",
    title: "تقسيط بدون فوائد",
    subtitle: "فاليو، سهولة، أو سيمبل على ٣ أو ٦ أو ١٢ شهراً",
  },
];

export const PROMO_CODES: Record<string, { discount: number; label: string }> = {
  RAYHANA10: { discount: 0.1, label: "خصم ١٠٪ على إجمالي المنتجات" },
  EID15: { discount: 0.15, label: "خصم ١٥٪ خاص بالهدايا" },
  "ريحانه": { discount: 0.1, label: "خصم ١٠٪ ترحيبي" },
};

export function getCellBgPosition(cell: 0 | 1 | 2 | 3): string {
  const x = cell % 2 === 0 ? "0%" : "100%";
  const y = cell < 2 ? "0%" : "100%";
  return `${x} ${y}`;
}
