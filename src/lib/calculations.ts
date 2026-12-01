import {
  EARLY_RETIRE_AGE,
  EARLY_RETIRE_SERVICE,
  GradeId,
  LEAVE_MIN_SERVICE_YEARS,
  MANDATORY_RETIREMENT_AGE,
  MIN_PENSION_AGE,
  MIN_PENSION_IQD,
  MIN_PENSION_SERVICE_YEARS,
  PENSION_RATE,
  SALARY_SCALE,
} from "./salary-data";

export interface EmployeeState {
  grade: GradeId;
  /** المرتبة داخل الدرجة: 1–11 */
  stage: number;
  /** سنوات الخدمة داخل الدرجة الحالية */
  yearsInGrade: number;
  /** إجمالي سنوات الخدمة التقاعدية */
  totalServiceYears: number;
  /** العمر الحالي بالسنوات */
  age: number;
}

export interface YearSnapshot {
  yearOffset: number;
  grade: GradeId;
  stage: number;
  monthlySalaryIqd: number;
  totalServiceYears: number;
  age: number;
  event?: "علاوة" | "ترفيع";
}

function getGrade(grade: GradeId) {
  const g = SALARY_SCALE.find((s) => s.id === grade);
  if (!g) throw new Error(`درجة غير معروفة: ${grade}`);
  return g;
}

/** تحويل ألف دينار → دينار */
export function toIqd(thousands: number): number {
  return thousands * 1000;
}

export function getNominalSalary(grade: GradeId, stage: number): number {
  const g = getGrade(grade);
  const idx = Math.min(Math.max(stage, 1), 11) - 1;
  return toIqd(g.stages[idx]);
}

export function formatIqd(amount: number): string {
  // Use latin digits so SSR and the browser always match (avoids dead UI after hydration errors).
  return new Intl.NumberFormat("ar-IQ", {
    maximumFractionDigits: 0,
    numberingSystem: "latn",
  }).format(Math.round(amount));
}

function cloneState(state: EmployeeState): EmployeeState {
  return { ...state };
}

/**
 * محاكاة سنة خدمة واحدة:
 * - علاوة سنوية (انتقال لمرتبة أعلى إن أمكن)
 * - ترفيع عند استكمال مدة الترفيع (تقدير افتراضي بمجرد الاستحقاق)
 */
export function advanceOneYear(state: EmployeeState): {
  next: EmployeeState;
  event?: "علاوة" | "ترفيع";
} {
  const next = cloneState(state);
  next.totalServiceYears += 1;
  next.age += 1;
  next.yearsInGrade += 1;

  const grade = getGrade(next.grade);
  let event: "علاوة" | "ترفيع" | undefined;

  // ترفيع إلى درجة أعلى (الدرجة الأصغر رقماً أعلى وظيفياً)
  if (
    next.grade > 1 &&
    next.yearsInGrade >= grade.promotionYears
  ) {
    next.grade = (next.grade - 1) as GradeId;
    next.stage = 1;
    next.yearsInGrade = 0;
    event = "ترفيع";
    return { next, event };
  }

  if (next.stage < 11) {
    next.stage += 1;
    event = "علاوة";
  }

  return { next, event };
}

export function projectCareer(
  start: EmployeeState,
  years: number,
): YearSnapshot[] {
  const snapshots: YearSnapshot[] = [
    {
      yearOffset: 0,
      grade: start.grade,
      stage: start.stage,
      monthlySalaryIqd: getNominalSalary(start.grade, start.stage),
      totalServiceYears: start.totalServiceYears,
      age: start.age,
    },
  ];

  let current = cloneState(start);
  for (let i = 1; i <= years; i++) {
    const { next, event } = advanceOneYear(current);
    current = next;
    snapshots.push({
      yearOffset: i,
      grade: current.grade,
      stage: current.stage,
      monthlySalaryIqd: getNominalSalary(current.grade, current.stage),
      totalServiceYears: current.totalServiceYears,
      age: current.age,
      event,
    });
  }

  return snapshots;
}

export function yearlyIncome(monthlyIqd: number): number {
  return monthlyIqd * 12;
}

export interface PensionResult {
  monthlyPensionIqd: number;
  averageSalaryIqd: number;
  serviceYearsUsed: number;
  lastSalaryIqd: number;
  capped: boolean;
  belowMinimumRaised: boolean;
  eligibleForPension: boolean;
  canRequestEarly: boolean;
  payableNow: boolean;
  notes: string[];
}

/**
 * احتساب الراتب التقاعدي وفق المادة 21:
 * معدل الراتب × 2.5% × سنوات الخدمة
 * الحد الأعلى: 100% من آخر راتب وظيفي
 */
export function calculatePension(
  stateAtRetirement: EmployeeState,
  salaryHistoryLast36MonthsApprox: number[],
): PensionResult {
  const notes: string[] = [];
  const lastSalary = getNominalSalary(
    stateAtRetirement.grade,
    stateAtRetirement.stage,
  );

  const history =
    salaryHistoryLast36MonthsApprox.length > 0
      ? salaryHistoryLast36MonthsApprox
      : [lastSalary];

  const averageSalaryIqd =
    history.reduce((a, b) => a + b, 0) / history.length;

  const serviceYearsUsed = stateAtRetirement.totalServiceYears;
  let monthly =
    averageSalaryIqd * PENSION_RATE * serviceYearsUsed;

  let capped = false;
  if (monthly > lastSalary) {
    monthly = lastSalary;
    capped = true;
    notes.push("تم تطبيق الحد الأعلى: لا يتجاوز الراتب التقاعدي آخر راتب وظيفي.");
  }

  let belowMinimumRaised = false;
  if (monthly > 0 && monthly < MIN_PENSION_IQD) {
    monthly = MIN_PENSION_IQD;
    belowMinimumRaised = true;
    notes.push(
      `رُفع الراتب إلى الحد الأدنى التقاعدي التقريبي (${formatIqd(MIN_PENSION_IQD)} دينار).`,
    );
  }

  const eligibleForPension =
    serviceYearsUsed >= MIN_PENSION_SERVICE_YEARS;
  const payableNow =
    eligibleForPension && stateAtRetirement.age >= MIN_PENSION_AGE;
  const canRequestEarly =
    stateAtRetirement.age >= EARLY_RETIRE_AGE ||
    serviceYearsUsed >= EARLY_RETIRE_SERVICE;

  if (!eligibleForPension) {
    notes.push(
      `الخدمة أقل من ${MIN_PENSION_SERVICE_YEARS} سنة — يستحق مكافأة تقاعدية بدلاً من راتب شهري (تقدير الراتب أدناه للإرشاد فقط).`,
    );
  } else if (!payableNow) {
    notes.push(
      `يُستحق الراتب، لكن صرفه يبدأ عند إكمال ${MIN_PENSION_AGE} سنة من العمر (ما لم تنطبق استثناءات قانونية).`,
    );
  }

  if (canRequestEarly) {
    notes.push(
      "يستوفي شروط طلب الإحالة الاختيارية (عمر 50 أو خدمة 25 سنة على الأقل).",
    );
  } else {
    notes.push(
      "للإحالة الاختيارية قبل السن القانونية: يلزم عمر 50 سنة أو خدمة 25 سنة على الأقل.",
    );
  }

  return {
    monthlyPensionIqd: Math.round(monthly),
    averageSalaryIqd: Math.round(averageSalaryIqd),
    serviceYearsUsed,
    lastSalaryIqd: lastSalary,
    capped,
    belowMinimumRaised,
    eligibleForPension,
    canRequestEarly,
    payableNow,
    notes,
  };
}

/** تقريب معدل آخر 36 شهراً من مسار الإسقاط السنوي */
export function approximateLast36Months(
  snapshots: YearSnapshot[],
): number[] {
  if (snapshots.length === 0) return [];
  const lastThree = snapshots.slice(-3);
  const months: number[] = [];
  for (const snap of lastThree) {
    for (let m = 0; m < 12; m++) months.push(snap.monthlySalaryIqd);
  }
  return months.slice(-36);
}

export type LeaveOption = "none" | "five" | "five_plus_renewal";

export interface LeaveResult {
  eligible: boolean;
  monthlyDuringLeaveIqd: number;
  monthlyDuringRenewalIqd: number;
  yearsCovered: number;
  totalPaidOverLeaveIqd: number;
  countsForPensionIfContributionsPaid: boolean;
  notes: string[];
}

/**
 * إجازة الخمس سنوات (إجازة طويلة الأجل):
 * - 5 سنوات براتب اسمي كامل
 * - تجديد مرة واحدة بنصف الراتب الاسمي
 * - تُحسب خدمة للتقاعد بشرط تسديد التوقيفات كاملة (حصة الدولة + الموظف)
 */
export function calculateFiveYearLeave(
  currentMonthlyIqd: number,
  totalServiceYears: number,
  option: LeaveOption,
): LeaveResult {
  const notes: string[] = [];
  const eligible = totalServiceYears >= LEAVE_MIN_SERVICE_YEARS;

  if (!eligible) {
    notes.push(
      `يشترط خدمة فعلية لا تقل عن ${LEAVE_MIN_SERVICE_YEARS} سنتين على الملاك الدائم.`,
    );
  }

  if (option === "none") {
    return {
      eligible,
      monthlyDuringLeaveIqd: 0,
      monthlyDuringRenewalIqd: 0,
      yearsCovered: 0,
      totalPaidOverLeaveIqd: 0,
      countsForPensionIfContributionsPaid: true,
      notes,
    };
  }

  const full = currentMonthlyIqd;
  const half = Math.round(currentMonthlyIqd / 2);

  if (option === "five") {
    notes.push("خلال الإجازة يُصرف الراتب الاسمي فقط (بدون مخصصات عادةً).");
    notes.push(
      "مدة الإجازة تُحسب خدمة للتقاعد إذا سدّد الموظف التوقيفات التقاعدية كاملة (حصته وحصة الدولة).",
    );
    return {
      eligible,
      monthlyDuringLeaveIqd: full,
      monthlyDuringRenewalIqd: 0,
      yearsCovered: 5,
      totalPaidOverLeaveIqd: full * 12 * 5,
      countsForPensionIfContributionsPaid: true,
      notes,
    };
  }

  notes.push("السنوات الخمس الأولى: راتب اسمي كامل.");
  notes.push("التجديد لخمس سنوات إضافية: نصف الراتب الاسمي.");
  notes.push(
    "مدة الإجازة تُحسب خدمة للتقاعد إذا سدّد الموظف التوقيفات التقاعدية كاملة.",
  );

  return {
    eligible,
    monthlyDuringLeaveIqd: full,
    monthlyDuringRenewalIqd: half,
    yearsCovered: 10,
    totalPaidOverLeaveIqd: full * 12 * 5 + half * 12 * 5,
    countsForPensionIfContributionsPaid: true,
    notes,
  };
}

export function yearsUntilMandatoryRetirement(age: number): number {
  return Math.max(0, MANDATORY_RETIREMENT_AGE - age);
}

export function getGradeName(grade: GradeId): string {
  return getGrade(grade).nameAr;
}
