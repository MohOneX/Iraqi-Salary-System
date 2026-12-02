/**
 * الاستقطاعات التلقائية من راتب الموظف العراقي
 *
 * - التوقيفات التقاعدية: المادة 17 من قانون التقاعد الموحد رقم 9 لسنة 2014
 *   (10% من الراتب الوظيفي يتحملها الموظف — الراتب الوظيفي = الاسمي بدون مخصصات)
 * - ضريبة الدخل: وفق آلية الهيئة العامة للضرائب للاستقطاع المباشر:
 *   الراتب الاسمي − التوقيفات التقاعدية − السماحات القانونية (+ أجر إضافي إن وُجد)
 *   ثم تُطبَّق الشرائح. المخصصات لا تُضاف لوعاء الضريبة في احتساب قسائم رواتب
 *   موظفي الدولة الشائع (مطابق لجداول/تطبيقات الاستقطاع المباشر المعتمدة).
 *
 * الشرائح الشهرية = الشرائح السنوية ÷ 12 (المادة 8 ثانياً من تعليمات 2007).
 */

export const EMPLOYEE_RETIREMENT_RATE = 0.1;

/** سماحات سنوية (تعليمات الاستقطاع المباشر / أمر 49 لسنة 2004 / المادة 12) */
export const TAX_ALLOWANCE_SINGLE = 2_500_000;
export const TAX_ALLOWANCE_MARRIED = 4_500_000;
export const TAX_ALLOWANCE_PER_CHILD = 200_000;
export const TAX_ALLOWANCE_AGE_63 = 300_000;

/** شرائح شهرية بعد السماح */
export const TAX_BRACKETS_MONTHLY: { upTo: number; rate: number }[] = [
  { upTo: 20_833, rate: 0.03 },
  { upTo: 41_667, rate: 0.05 },
  { upTo: 83_333, rate: 0.1 },
  { upTo: Number.POSITIVE_INFINITY, rate: 0.15 },
];

export interface DeductionLine {
  id: string;
  label: string;
  amountIqd: number;
  kind: "earning" | "deduction" | "total" | "net";
}

export interface TaxStep {
  id: string;
  label: string;
  amountIqd: number;
}

export interface DeductionResult {
  retirementMonthlyIqd: number;
  taxMonthlyIqd: number;
  totalDeductionsMonthlyIqd: number;
  grossMonthlyIqd: number;
  netMonthlyIqd: number;
  annualTaxIqd: number;
  annualExemptionIqd: number;
  taxableAnnualIqd: number;
  taxableAllowancesMonthlyIqd: number;
  exemptAllowancesMonthlyIqd: number;
  taxSteps: TaxStep[];
  lines: DeductionLine[];
  notes: string[];
}

export function taxOnMonthlyTaxable(taxable: number): number {
  if (taxable <= 0) return 0;
  let remaining = taxable;
  let lower = 0;
  let tax = 0;
  for (const bracket of TAX_BRACKETS_MONTHLY) {
    const span = Math.min(remaining, bracket.upTo - lower);
    if (span <= 0) break;
    tax += span * bracket.rate;
    remaining -= span;
    lower = bracket.upTo;
    if (remaining <= 0) break;
  }
  return tax;
}

/** توافق خلفي مع الاستيرادات السابقة */
export function taxOnAnnualTaxable(taxable: number): number {
  return taxOnMonthlyTaxable(taxable / 12) * 12;
}

/**
 * السماح القانوني السنوي.
 * سماح الأولاد للمتزوج وفق المادة 12: يشمل البنات المعالات، والعاجزين عن الكسب،
 * والمستمرين على الدراسة حتى إكمال المنهج أو سن 25 (أقصر الأجلين)،
 * ولا يُمنح عمن أتم 18 وله دخل مستقل يزيد على 200,000 سنوياً.
 */
export function annualPersonalExemption(input: {
  married: boolean;
  children: number;
  age: number;
}): number {
  const kids = Math.max(0, Math.floor(input.children));
  let exemption = input.married ? TAX_ALLOWANCE_MARRIED : TAX_ALLOWANCE_SINGLE;
  if (input.married && kids > 0) {
    exemption += kids * TAX_ALLOWANCE_PER_CHILD;
  }
  if (input.age >= 63) {
    exemption += TAX_ALLOWANCE_AGE_63;
  }
  return exemption;
}

/**
 * احتساب صافي الراتب بعد التوقيفات التقاعدية وضريبة الدخل تلقائياً.
 */
export function calculateDeductions(input: {
  nominalIqd: number;
  allowancesTotalIqd: number;
  married: boolean;
  children: number;
  age: number;
}): DeductionResult {
  const notes: string[] = [];
  const taxSteps: TaxStep[] = [];
  const nominal = Math.max(0, input.nominalIqd);
  const allowances = Math.max(0, input.allowancesTotalIqd);
  const grossMonthly = nominal + allowances;

  const retirementMonthly = Math.round(nominal * EMPLOYEE_RETIREMENT_RATE);
  notes.push(
    "التوقيفات التقاعدية: 10% من الراتب الوظيفي (الاسمي بدون مخصصات) يتحملها الموظف — المادة 17 من قانون التقاعد الموحد.",
  );

  const annualExemption = annualPersonalExemption({
    married: input.married,
    children: input.children,
    age: input.age,
  });
  const monthlyExemption = Math.round(annualExemption / 12);

  if (input.married) {
    const kids = Math.max(0, Math.floor(input.children));
    notes.push(
      kids > 0
        ? `السماح القانوني: ${TAX_ALLOWANCE_MARRIED.toLocaleString("en-IQ")} للمتزوج + ${TAX_ALLOWANCE_PER_CHILD.toLocaleString("en-IQ")} × ${kids} أولاد (المادة 12 — قانون ضريبة الدخل).`
        : `السماح القانوني للمتزوج (زوجة ربة بيت / دمج الدخل): ${TAX_ALLOWANCE_MARRIED.toLocaleString("en-IQ")} دينار سنوياً.`,
    );
    if (kids > 0) {
      notes.push(
        "سماح الأولاد وفق المادة 12: يشمل البنات المعالات والعاجزين عن الكسب، ويستمر للطالب حتى إكمال الدراسة أو سن 25 (أقصر الأجلين)، ولا يُمنح عمن أتم 18 وله دخل مستقل يزيد على 200,000 سنوياً.",
      );
    }
  } else {
    notes.push(
      `السماح القانوني للأعزب: ${TAX_ALLOWANCE_SINGLE.toLocaleString("en-IQ")} دينار سنوياً` +
        (input.age >= 63
          ? ` + ${TAX_ALLOWANCE_AGE_63.toLocaleString("en-IQ")} لتجاوز 63.`
          : ".") +
        (input.children > 0
          ? " (لاحتساب سماح الأولاد اختر متزوج/مستحق إعالة)."
          : ""),
    );
  }

  notes.push(
    "ضريبة الدخل وفق آلية الهيئة العامة للضرائب: الراتب الاسمي − التوقيفات التقاعدية − السماح القانوني، ثم الشرائح الشهرية 3%/5%/10%/15%.",
  );

  // وعاء الضريبة الشهري = الاسمي − التوقيفات − السماح (بدون إضافة المخصصات)
  const monthlyTaxableBase = Math.max(
    0,
    nominal - retirementMonthly - monthlyExemption,
  );
  const taxMonthly = Math.round(taxOnMonthlyTaxable(monthlyTaxableBase));
  const annualTax = taxMonthly * 12;
  const taxableAnnual = monthlyTaxableBase * 12;

  taxSteps.push(
    {
      id: "nominal",
      label: "الراتب الاسمي الشهري",
      amountIqd: nominal,
    },
    {
      id: "retirement",
      label: "طرح التوقيفات التقاعدية (10%)",
      amountIqd: -retirementMonthly,
    },
    {
      id: "exemption",
      label: "طرح السماح القانوني الشهري",
      amountIqd: -monthlyExemption,
    },
    {
      id: "taxable",
      label: "الدخل الشهري الخاضع للضريبة",
      amountIqd: monthlyTaxableBase,
    },
    {
      id: "tax",
      label: "ضريبة الدخل الشهرية (شرائح 3%/5%/10%/15%)",
      amountIqd: taxMonthly,
    },
  );

  const totalDeductions = retirementMonthly + taxMonthly;
  const netMonthly = Math.max(0, grossMonthly - totalDeductions);

  const lines: DeductionLine[] = [
    {
      id: "nominal",
      label: "الراتب الاسمي",
      amountIqd: nominal,
      kind: "earning",
    },
  ];

  return {
    retirementMonthlyIqd: retirementMonthly,
    taxMonthlyIqd: taxMonthly,
    totalDeductionsMonthlyIqd: totalDeductions,
    grossMonthlyIqd: grossMonthly,
    netMonthlyIqd: netMonthly,
    annualTaxIqd: annualTax,
    annualExemptionIqd: annualExemption,
    taxableAnnualIqd: taxableAnnual,
    // المخصصات تُصرف كاملة ولا تدخل وعاء الاستقطاع المباشر الشائع
    taxableAllowancesMonthlyIqd: 0,
    exemptAllowancesMonthlyIqd: allowances,
    taxSteps,
    lines,
    notes,
  };
}
