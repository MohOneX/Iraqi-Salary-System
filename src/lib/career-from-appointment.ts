import {
  CertificateId,
  CERTIFICATES,
} from "./allowances";
import {
  EmployeeState,
  formatIqd,
  getGradeName,
  getNominalSalary,
  projectCareer,
} from "./calculations";
import { GradeId } from "./salary-data";

export interface AppointmentResult {
  valid: boolean;
  hireDate: Date | null;
  yearsOfService: number;
  yearsInCurrentGrade: number;
  state: EmployeeState;
  nominalIqd: number;
  notes: string[];
  error?: string;
}

function parseYmd(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y!, m! - 1, d!);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== y ||
    date.getMonth() !== m! - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

/** عدد السنوات الكاملة المكتملة بين تاريخين */
export function completedYearsBetween(from: Date, to: Date): number {
  let years = to.getFullYear() - from.getFullYear();
  const monthDiff = to.getMonth() - from.getMonth();
  const dayDiff = to.getDate() - from.getDate();
  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    years -= 1;
  }
  return Math.max(0, years);
}

export function buildDateString(
  year: number,
  month: number,
  day: number,
): string {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ageFromBirthDate(
  birthDateStr: string,
  asOf?: Date,
): { valid: boolean; age: number; error?: string } {
  const birth = parseYmd(birthDateStr);
  if (!birth) {
    return {
      valid: false,
      age: 0,
      error: "أدخل تاريخ ميلاد صحيح (يوم / شهر / سنة).",
    };
  }
  if (!asOf) {
    return { valid: false, age: 0 };
  }
  if (birth > asOf) {
    return {
      valid: false,
      age: 0,
      error: "تاريخ الميلاد لا يمكن أن يكون في المستقبل.",
    };
  }
  const age = completedYearsBetween(birth, asOf);
  if (age < 16) {
    return {
      valid: false,
      age,
      error: "العمر المحسوب أقل من المعتاد للتعيين. تحقق من تاريخ الميلاد.",
    };
  }
  return { valid: true, age };
}

/**
 * يحسب الدرجة والمرتبة الحالية تقديراً من:
 * - تاريخ التعيين
 * - شهادة التعيين (المادة 4)
 * - افتراض العلاوة السنوية والترفيع عند استحقاق المدة
 */
export function resolveFromAppointment(options: {
  hireDateStr: string;
  certificateId: CertificateId;
  age: number;
  asOf?: Date;
  /** أشهر القدم من كتب الشكر (تسرّع العلاوة والترفيع) */
  thanksMonths?: number;
}): AppointmentResult {
  const notes: string[] = [];
  const hireDate = parseYmd(options.hireDateStr);
  if (!hireDate) {
    return {
      valid: false,
      hireDate: null,
      yearsOfService: 0,
      yearsInCurrentGrade: 0,
      state: {
        grade: 7,
        stage: 1,
        yearsInGrade: 0,
        totalServiceYears: 0,
        age: options.age,
      },
      nominalIqd: 0,
      notes,
      error: "أدخل تاريخ تعيين صحيح (يوم / شهر / سنة).",
    };
  }

  const cert = CERTIFICATES.find((c) => c.id === options.certificateId)!;

  // Caller should pass asOf from the client after mount to avoid prerender time reads.
  if (!options.asOf) {
    return {
      valid: false,
      hireDate,
      yearsOfService: 0,
      yearsInCurrentGrade: 0,
      state: {
        grade: cert.startGrade as GradeId,
        stage: cert.startStage,
        yearsInGrade: 0,
        totalServiceYears: 0,
        age: options.age,
      },
      nominalIqd: getNominalSalary(
        cert.startGrade as GradeId,
        cert.startStage,
      ),
      notes: ["جاري تحديد تاريخ اليوم لاحتساب سنوات الخدمة..."],
    };
  }

  const asOf = options.asOf;
  if (hireDate > asOf) {
    return {
      valid: false,
      hireDate,
      yearsOfService: 0,
      yearsInCurrentGrade: 0,
      state: {
        grade: 7,
        stage: 1,
        yearsInGrade: 0,
        totalServiceYears: 0,
        age: options.age,
      },
      nominalIqd: 0,
      notes,
      error: "تاريخ التعيين لا يمكن أن يكون في المستقبل.",
    };
  }

  const yearsOfService = completedYearsBetween(hireDate, asOf);
  const thanksMonths = Math.max(0, options.thanksMonths ?? 0);
  const thanksYears = Math.floor(thanksMonths / 12);
  const advancementYears = yearsOfService + thanksYears;

  const start: EmployeeState = {
    grade: cert.startGrade as GradeId,
    stage: cert.startStage,
    yearsInGrade: 0,
    totalServiceYears: 0,
    age: Math.max(18, options.age - yearsOfService),
  };

  const path = projectCareer(start, advancementYears);
  const end = path[path.length - 1]!;

  // تقدير سنوات الخدمة داخل الدرجة الحالية من أحداث الترفيع
  let yearsInCurrentGrade = 0;
  for (let i = path.length - 1; i >= 1; i--) {
    if (path[i]!.event === "ترفيع") break;
    yearsInCurrentGrade += 1;
  }

  const state: EmployeeState = {
    grade: end.grade,
    stage: end.stage,
    yearsInGrade: yearsInCurrentGrade,
    // الخدمة التقاعدية تبقى بالسنوات الفعلية دون قدم كتب الشكر
    totalServiceYears: yearsOfService,
    age: options.age,
  };

  notes.push(
    `التسكين عند التعيين وفق المادة 4: الدرجة ${getGradeName(cert.startGrade as GradeId)} — المرتبة ${formatIqd(cert.startStage)}.`,
  );
  notes.push(
    `سنوات الخدمة المكتملة حتى اليوم: ${formatIqd(yearsOfService)} سنة (تقديري بالعلاوة والترفيع عند الاستحقاق).`,
  );
  if (thanksYears > 0) {
    notes.push(
      `كتب الشكر أضافت قدماً يعادل ${formatIqd(thanksYears)} سنة (${formatIqd(thanksMonths)} شهراً) لتسريع العلاوة والترفيع.`,
    );
  }
  notes.push(
    "الترفيع الفعلي يحتاج درجة شاغرة وموافقة الدائرة، لذلك قد تختلف درجتك الحقيقية قليلاً.",
  );

  return {
    valid: true,
    hireDate,
    yearsOfService,
    yearsInCurrentGrade,
    state,
    nominalIqd: getNominalSalary(state.grade, state.stage),
    notes,
  };
}
