/**
 * المخصصات وفق قانون رواتب موظفي الدولة رقم 22 لسنة 2008 المعدّل
 * وتعليمات/قرارات خاصة تختلف حسب الجهة (تربية، جامعات، هندسة...).
 */

export type CertificateId =
  | "none"
  | "primary"
  | "intermediate"
  | "preparatory"
  | "institute"
  | "bachelor"
  | "bachelor5"
  | "master"
  | "doctorate";

export type PositionId =
  | "none"
  | "section_head"
  | "dept_manager"
  | "formation_manager"
  | "school_manager"
  | "deputy_dg";

export type GeoId =
  | "none"
  | "governorate"
  | "district"
  | "subdistrict"
  | "rural"
  | "remote";

/** معرف خيار الخطورة — يشمل النسب العامة والخاصة بالوزارات */
export type DangerId = string;

export type MinistryId =
  | "general"
  | "education"
  | "higher_education"
  | "health"
  | "oil"
  | "justice"
  | "electricity"
  | "construction";

export type EngineeringId = "none" | "hq" | "site";

export type UniversityServiceId = "none" | "full" | "admin";

export interface DangerOption {
  id: DangerId;
  nameAr: string;
  percent: number;
  /** إن وُجدت، يظهر الخيار لهذه الوزارات فقط؛ وإلا للجميع */
  ministries?: MinistryId[];
  legalNote?: string;
}

export interface CertificateOption {
  id: CertificateId;
  nameAr: string;
  /** درجة التعيين الأولى وفق المادة 4 */
  startGrade: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  startStage: number;
  /** نسبة مخصصات الشهادة أو الحرفة */
  certificatePercent: number;
}

export const CERTIFICATES: CertificateOption[] = [
  {
    id: "none",
    nameAr: "بدون شهادة / حرفة",
    startGrade: 10,
    startStage: 1,
    certificatePercent: 15,
  },
  {
    id: "primary",
    nameAr: "ابتدائية",
    startGrade: 10,
    startStage: 4,
    certificatePercent: 15,
  },
  {
    id: "intermediate",
    nameAr: "متوسطة",
    startGrade: 9,
    startStage: 1,
    certificatePercent: 25,
  },
  {
    id: "preparatory",
    nameAr: "إعدادية",
    startGrade: 8,
    startStage: 1,
    certificatePercent: 25,
  },
  {
    id: "institute",
    nameAr: "دبلوم معهد (سنتان بعد الإعدادية)",
    startGrade: 8,
    startStage: 5,
    certificatePercent: 35,
  },
  {
    id: "bachelor",
    nameAr: "بكالوريوس (4 سنوات)",
    startGrade: 7,
    startStage: 1,
    certificatePercent: 45,
  },
  {
    id: "bachelor5",
    nameAr: "بكالوريوس 5 سنوات (هندسة / صيدلة / أسنان / بيطري)",
    startGrade: 6,
    startStage: 1,
    certificatePercent: 45,
  },
  {
    id: "master",
    nameAr: "ماجستير أو طب (6 سنوات)",
    startGrade: 6,
    startStage: 3,
    certificatePercent: 75,
  },
  {
    id: "doctorate",
    nameAr: "دكتوراه",
    startGrade: 5,
    startStage: 3,
    certificatePercent: 100,
  },
];

export const POSITIONS: { id: PositionId; nameAr: string; percent: number }[] =
  [
    { id: "none", nameAr: "لا يوجد منصب إشرافي", percent: 0 },
    { id: "section_head", nameAr: "رئيس شعبة / معاون مدير", percent: 15 },
    { id: "dept_manager", nameAr: "مدير قسم", percent: 20 },
    {
      id: "formation_manager",
      nameAr: "إدارة تشكيل دون دائرة",
      percent: 25,
    },
    {
      id: "school_manager",
      nameAr: "مدير مدرسة / مشرف تربوي",
      percent: 25,
    },
    { id: "deputy_dg", nameAr: "معاون مدير عام", percent: 30 },
  ];

export const GEO_OPTIONS: { id: GeoId; nameAr: string; amountIqd: number }[] =
  [
    { id: "none", nameAr: "لا تنطبق / نقل مجاني", amountIqd: 0 },
    { id: "governorate", nameAr: "مركز محافظة", amountIqd: 20_000 },
    { id: "district", nameAr: "مركز قضاء", amountIqd: 30_000 },
    { id: "subdistrict", nameAr: "مركز ناحية", amountIqd: 40_000 },
    { id: "rural", nameAr: "مناطق ريفية", amountIqd: 50_000 },
    { id: "remote", nameAr: "مناطق نائية", amountIqd: 60_000 },
  ];

/**
 * خيارات الخطورة حسب الجهة.
 * - العامة (20–30%): المادة 13 من قانون 22 لسنة 2008 وتعليمات المالية 2 لسنة 2024
 * - الصحة: قرار مجلس الوزراء 61 لسنة 2019 (80%) + موافقة معلنة 2023 برفعها إلى 100% للمهن الصحية/التمريض
 */
export const DANGER_OPTIONS: DangerOption[] = [
  { id: "none", nameAr: "بدون خطورة مهنية", percent: 0 },
  {
    id: "low",
    nameAr: "أقل خطورة عامة (20%)",
    percent: 20,
    legalNote: "المادة 13 من قانون 22 لسنة 2008",
  },
  {
    id: "medium",
    nameAr: "متوسط الخطورة العامة (25%)",
    percent: 25,
    legalNote: "تعليمات مخصصات الخطورة المهنية رقم 2 لسنة 2024",
  },
  {
    id: "high",
    nameAr: "أكثر خطورة عامة (30%)",
    percent: 30,
    legalNote: "المادة 13 من قانون 22 لسنة 2008",
  },
  {
    id: "health_100",
    nameAr: "مهن صحية / تمريض — خطورة 100%",
    percent: 100,
    ministries: ["health"],
    legalNote:
      "موافقة رئاسة الوزراء المعلن عنها (2023) لرفع مخصصات خطورة الملاكات التمريضية والمهن الصحية إلى 100%",
  },
  {
    id: "health_80",
    nameAr: "مهن صحية / تمريض — خطورة 80%",
    percent: 80,
    ministries: ["health"],
    legalNote:
      "قرار مجلس الوزراء رقم 61 لسنة 2019 (كانت 50% ثم زيدت 30% لتصبح 80%)",
  },
  {
    id: "health_doctor_150",
    nameAr: "أطباء مقيمون / تدرج — خطورة 150%",
    percent: 150,
    ministries: ["health"],
    legalNote: "نسب متداولة لخطورة الأطباء المقيمين والتدرج في دوائر الصحة (150%)",
  },
  {
    id: "health_admin_30",
    nameAr: "إداري في الصحة — خطورة 30%",
    percent: 30,
    ministries: ["health"],
    legalNote: "نسبة عامة لمن لا يشمله قرار المهن الصحية الخاصة",
  },
  {
    id: "oil_field_30",
    nameAr: "موقع حقلي / خارج المقر (30%)",
    percent: 30,
    ministries: ["oil"],
    legalNote: "مخصصات قطاع النفط للعاملين خارج مقر الوزارة/الشركات",
  },
  {
    id: "elec_tech_75",
    nameAr: "فني صيانة/خطوط نقل — حتى 75%",
    percent: 75,
    ministries: ["electricity"],
    legalNote: "تعديلات وزارة الكهرباء 2025 للملاكات الفنية في الصيانة وخطوط النقل",
  },
  {
    id: "elec_admin_70",
    nameAr: "إداري/مالي/رقابي — حتى 70%",
    percent: 70,
    ministries: ["electricity"],
    legalNote: "تعديلات وزارة الكهرباء 2025 للملاكات الإدارية والمالية",
  },
  {
    id: "justice_30",
    nameAr: "خطورة عدلية عامة (30%)",
    percent: 30,
    ministries: ["justice"],
    legalNote: "قرارات وزارة العدل بمنح الخطورة بنسبة 30% لشرائح واسعة من المنتسبين",
  },
];

export function getDangerOptionsForMinistry(
  ministryId: MinistryId,
): DangerOption[] {
  return DANGER_OPTIONS.filter(
    (opt) => !opt.ministries || opt.ministries.includes(ministryId),
  );
}

export const ENGINEERING_OPTIONS: {
  id: EngineeringId;
  nameAr: string;
  percent: number;
}[] = [
  { id: "none", nameAr: "لست مشمولاً بالمخصصات الهندسية", percent: 0 },
  {
    id: "hq",
    nameAr: "مهندس في مركز الوزارة/الإدارة (35%)",
    percent: 35,
  },
  {
    id: "site",
    nameAr: "مهندس في موقع عمل/مشروع (50%)",
    percent: 50,
  },
];

export const UNIVERSITY_OPTIONS: {
  id: UniversityServiceId;
  nameAr: string;
  percent: number;
}[] = [
  { id: "none", nameAr: "لست من موظفي الخدمة الجامعية", percent: 0 },
  { id: "full", nameAr: "خدمة جامعية متفرغ (100%)", percent: 100 },
  { id: "admin", nameAr: "إداري ملازم للخدمة الجامعية (75%)", percent: 75 },
];

export interface MinistryPreset {
  id: MinistryId;
  nameAr: string;
  defaultDanger: DangerId;
  /** مخصص مهني مقطوع (مثل تربية) */
  flatProfessionalIqd: number;
  /** مخصصات مقطوعة إضافية خاصة بالوزارة (عدل/سجون...) */
  extraFlatIqd: number;
  extraFlatLabel?: string;
  defaultUniversity: UniversityServiceId;
  defaultEngineering: EngineeringId;
  hint: string;
}

export const MINISTRIES: MinistryPreset[] = [
  {
    id: "general",
    nameAr: "وزارة / جهة عامة",
    defaultDanger: "none",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "none",
    hint: "المخصصات الأساسية من قانون 22 لسنة 2008 (شهادة، منصب، موقع، خطورة 20–30%).",
  },
  {
    id: "education",
    nameAr: "وزارة التربية",
    defaultDanger: "none",
    flatProfessionalIqd: 300_000,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "none",
    hint: "مخصص مهني مقطوع 300 ألف دينار لمنتسبي التربية (تعديل قانون التربية 2025) + مخصصات الشهادة والموقع.",
  },
  {
    id: "higher_education",
    nameAr: "وزارة التعليم العالي",
    defaultDanger: "none",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "full",
    defaultEngineering: "none",
    hint: "مخصصات خدمة جامعية: 100% للمتفرغ أو 75% للإداري الملازم (أمر تشريعي 6 لسنة 2005)، إضافة لمخصصات الشهادة.",
  },
  {
    id: "health",
    nameAr: "وزارة الصحة",
    defaultDanger: "health_100",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "none",
    hint: "للمهن الصحية والتمريض: خطورة 100% (موافقة معلنة 2023) أو 80% وفق قرار مجلس الوزراء 61 لسنة 2019. اختر عنوانك الوظيفي في خيارات الخطورة.",
  },
  {
    id: "oil",
    nameAr: "وزارة النفط",
    defaultDanger: "oil_field_30",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "none",
    hint: "غالباً 30% للعاملين في المواقع الحقلية خارج المقر؛ المهندسون قد يجمعون مخصصات هندسية أيضاً.",
  },
  {
    id: "justice",
    nameAr: "وزارة العدل",
    defaultDanger: "justice_30",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "none",
    hint: "خطورة عامة 30% لشرائح واسعة. للمحققين العدليين والسجون مبالغ مقطوعة خاصة يمكن إضافتها يدوياً من قسيمة الراتب إن وُجدت.",
  },
  {
    id: "electricity",
    nameAr: "وزارة الكهرباء",
    defaultDanger: "elec_tech_75",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "hq",
    hint: "تعديلات 2025: فنيو الصيانة/خطوط النقل حتى 75%، والإداريون حتى 70%. المهندسون قد يستحقون أيضاً مخصصات هندسية 35% أو 50%.",
  },
  {
    id: "construction",
    nameAr: "وزارة الإعمار والإسكان / الأشغال",
    defaultDanger: "low",
    flatProfessionalIqd: 0,
    extraFlatIqd: 0,
    defaultUniversity: "none",
    defaultEngineering: "hq",
    hint: "المهندسون مشمولون بقرار مجلس الوزراء 233 لسنة 2008: 35% في المقر أو 50% في موقع المشروع.",
  },
];

export const MAX_PERCENT_ALLOWANCES = 200;
export const FAMILY_SPOUSE_IQD = 50_000;
export const FAMILY_CHILD_IQD = 10_000;
export const MAX_CHILDREN = 4;

export interface AllowanceInput {
  nominalIqd: number;
  certificateId: CertificateId;
  positionId: PositionId;
  geoId: GeoId;
  dangerId: DangerId;
  engineeringId: EngineeringId;
  universityId: UniversityServiceId;
  ministryId: MinistryId;
  married: boolean;
  children: number;
}

export interface AllowanceLine {
  id: string;
  label: string;
  amountIqd: number;
  percent?: number;
  capped?: boolean;
  excludedFromCap?: boolean;
}

export interface AllowanceResult {
  lines: AllowanceLine[];
  percentTotalBeforeCap: number;
  percentTotalAfterCap: number;
  flatTotal: number;
  allowancesTotal: number;
  totalSalaryIqd: number;
  capped: boolean;
  notes: string[];
}

export function calculateAllowances(input: AllowanceInput): AllowanceResult {
  const notes: string[] = [];
  const cert = CERTIFICATES.find((c) => c.id === input.certificateId)!;
  const position = POSITIONS.find((p) => p.id === input.positionId)!;
  const geo = GEO_OPTIONS.find((g) => g.id === input.geoId)!;
  const danger =
    DANGER_OPTIONS.find((d) => d.id === input.dangerId) ??
    DANGER_OPTIONS.find((d) => d.id === "none")!;
  const engineering = ENGINEERING_OPTIONS.find(
    (e) => e.id === input.engineeringId,
  )!;
  const university = UNIVERSITY_OPTIONS.find(
    (u) => u.id === input.universityId,
  )!;
  const ministry = MINISTRIES.find((m) => m.id === input.ministryId)!;

  const percentItems: AllowanceLine[] = [];

  if (cert.certificatePercent > 0) {
    percentItems.push({
      id: "certificate",
      label:
        cert.id === "none" || cert.id === "primary"
          ? `مخصصات حرفة/شهادة (${cert.certificatePercent}%)`
          : `مخصصات شهادة — ${cert.nameAr} (${cert.certificatePercent}%)`,
      amountIqd: Math.round(
        (input.nominalIqd * cert.certificatePercent) / 100,
      ),
      percent: cert.certificatePercent,
    });
  }

  if (position.percent > 0) {
    percentItems.push({
      id: "position",
      label: `مخصصات منصب — ${position.nameAr} (${position.percent}%)`,
      amountIqd: Math.round((input.nominalIqd * position.percent) / 100),
      percent: position.percent,
    });
  }

  if (danger.percent > 0) {
    percentItems.push({
      id: "danger",
      label: `مخصصات خطورة مهنية — ${danger.nameAr}`,
      amountIqd: Math.round((input.nominalIqd * danger.percent) / 100),
      percent: danger.percent,
    });
    if (danger.legalNote) {
      notes.push(`سند الخطورة: ${danger.legalNote}`);
    }
  }

  if (engineering.percent > 0) {
    percentItems.push({
      id: "engineering",
      label: `مخصصات هندسية (${engineering.percent}%)`,
      amountIqd: Math.round((input.nominalIqd * engineering.percent) / 100),
      percent: engineering.percent,
    });
  }

  if (university.percent > 0) {
    percentItems.push({
      id: "university",
      label: `مخصصات خدمة جامعية (${university.percent}%)`,
      amountIqd: Math.round((input.nominalIqd * university.percent) / 100),
      percent: university.percent,
    });
  }

  const percentTotalBeforeCap = percentItems.reduce(
    (s, l) => s + (l.percent ?? 0),
    0,
  );
  let percentAmount = percentItems.reduce((s, l) => s + l.amountIqd, 0);
  const maxPercentAmount = Math.round(
    (input.nominalIqd * MAX_PERCENT_ALLOWANCES) / 100,
  );
  let capped = false;

  if (percentAmount > maxPercentAmount) {
    capped = true;
    const scale = maxPercentAmount / percentAmount;
    for (const line of percentItems) {
      line.amountIqd = Math.round(line.amountIqd * scale);
      line.capped = true;
    }
    percentAmount = maxPercentAmount;
    notes.push(
      `طُبّق سقف المادة 16: مجموع المخصصات النسبية لا يتجاوز ${MAX_PERCENT_ALLOWANCES}% من الراتب الاسمي.`,
    );
  }

  const flatLines: AllowanceLine[] = [];

  if (geo.amountIqd > 0) {
    flatLines.push({
      id: "geo",
      label: `موقع جغرافي — ${geo.nameAr}`,
      amountIqd: geo.amountIqd,
    });
  }

  if (ministry.flatProfessionalIqd > 0) {
    flatLines.push({
      id: "ministry_flat",
      label: `مخصص مهني مقطوع — ${ministry.nameAr}`,
      amountIqd: ministry.flatProfessionalIqd,
    });
  }

  if (ministry.extraFlatIqd > 0) {
    flatLines.push({
      id: "ministry_extra_flat",
      label: ministry.extraFlatLabel ?? `مخصص إضافي — ${ministry.nameAr}`,
      amountIqd: ministry.extraFlatIqd,
    });
  }

  if (input.married) {
    flatLines.push({
      id: "spouse",
      label: "مخصصات إعالة زوجية",
      amountIqd: FAMILY_SPOUSE_IQD,
      excludedFromCap: true,
    });
  }

  const childCount = Math.min(
    Math.max(0, input.children),
    MAX_CHILDREN,
  );
  if (childCount > 0) {
    flatLines.push({
      id: "children",
      label: `مخصصات أطفال (${childCount})`,
      amountIqd: childCount * FAMILY_CHILD_IQD,
      excludedFromCap: true,
    });
  }

  const flatTotal = flatLines.reduce((s, l) => s + l.amountIqd, 0);
  const lines = [...percentItems, ...flatLines];
  const allowancesTotal = percentAmount + flatTotal;

  notes.push(ministry.hint);
  notes.push(
    "مخصصات الإعالة والأطفال (المادة 14) مستثناة من سقف الـ200%. الراتب الكلي تقديري وقد تختلف قسيمة دائرتك.",
  );

  return {
    lines,
    percentTotalBeforeCap,
    percentTotalAfterCap: Math.min(
      percentTotalBeforeCap,
      MAX_PERCENT_ALLOWANCES,
    ),
    flatTotal,
    allowancesTotal,
    totalSalaryIqd: input.nominalIqd + allowancesTotal,
    capped,
    notes,
  };
}
