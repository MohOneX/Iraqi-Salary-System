/**
 * الاستقطاعات التلقائية من راتب الموظف العراقي
 *
 * - التوقيفات التقاعدية: المادة 17 من قانون التقاعد الموحد رقم 9 لسنة 2014
 *   (10% من الراتب الوظيفي يتحملها الموظف — الراتب الوظيفي = الاسمي بدون مخصصات)
 * - ضريبة الدخل: قانون ضريبة الدخل رقم 113 لسنة 1982 + تعليمات الاستقطاع المباشر رقم 1 لسنة 2007
 *
 * معادلة الضريبة المعتمدة:
 * 1) مجموع المدخولات = الراتب الاسمي + المخصصات الخاضعة (بعد إعفاء 30% من الاسمي لكافة مخصصات القطاع العام)
 * 2) يُطرح: التوقيفات التقاعدية (حصة الموظف)
 * 3) يُطرح: السماح القانوني السنوي
 * 4) الباقي × شرائح 3% / 5% / 10% / 15%
 */

export const EMPLOYEE_RETIREMENT_RATE = 0.1;
export const ALLOWANCE_TAX_EXEMPTION_RATE = 0.3;

/** سماحات سنوية (تعليمات الاستقطاع المباشر / أمر 49 لسنة 2004) */
export const TAX_ALLOWANCE_SINGLE = 2_500_000;
export const TAX_ALLOWANCE_MARRIED = 4_500_000;
export const TAX_ALLOWANCE_PER_CHILD = 200_000;
export const TAX_ALLOWANCE_AGE_63 = 300_000;

/** شرائح سنوية بعد السماح — المادة 8 من تعليمات 2007 والمادة 13 من قانون 113 */
export const TAX_BRACKETS_ANNUAL: { upTo: number; rate: number }[] = [
  { upTo: 250_000, rate: 0.03 },
  { upTo: 500_000, rate: 0.05 },
  { upTo: 1_000_000, rate: 0.1 },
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

export function taxOnAnnualTaxable(taxable: number): number {
  if (taxable <= 0) return 0;
  let remaining = taxable;
  let lower = 0;
  let tax = 0;
  for (const bracket of TAX_BRACKETS_ANNUAL) {
    const span = Math.min(remaining, bracket.upTo - lower);
    if (span <= 0) break;
    tax += span * bracket.rate;
    remaining -= span;
    lower = bracket.upTo;
    if (remaining <= 0) break;
  }
  return tax;
}

/**
 * السماح القانوني السنوي.
 * سماح الأولاد يُمنح للمتزوج (زوجة ربة بيت / دمج الدخل) وفق المادة 5 من تعليمات 2007.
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

  const exemptCap = Math.round(nominal * ALLOWANCE_TAX_EXEMPTION_RATE);
  const exemptAllowancesMonthly = Math.min(allowances, exemptCap);
  const taxableAllowancesMonthly = Math.max(
    0,
    allowances - exemptAllowancesMonthly,
  );
  notes.push(
    "مخصصات القطاع العام: يُعفى ما لا يزيد على 30% من الراتب الاسمي الشهري من الضريبة (كافة المخصصات)، وما زاد يخضع لها — المادة 6 من تعليمات الاستقطاع المباشر رقم 1 لسنة 2007.",
  );

  const annualExemption = annualPersonalExemption({
    married: input.married,
    children: input.children,
    age: input.age,
  });

  if (input.married) {
    const kids = Math.max(0, Math.floor(input.children));
    notes.push(
      kids > 0
        ? `السماح القانوني السنوي: ${TAX_ALLOWANCE_MARRIED.toLocaleString("en-IQ")} للمتزوج + ${TAX_ALLOWANCE_PER_CHILD.toLocaleString("en-IQ")} × ${kids} أولاد` +
            (input.age >= 63
              ? ` + ${TAX_ALLOWANCE_AGE_63.toLocaleString("en-IQ")} لتجاوز 63.`
              : ".")
        : `السماح القانوني السنوي للمتزوج (زوجة ربة بيت / دمج الدخل): ${TAX_ALLOWANCE_MARRIED.toLocaleString("en-IQ")} دينار.`,
    );
  } else {
    notes.push(
      `السماح القانوني السنوي للأعزب: ${TAX_ALLOWANCE_SINGLE.toLocaleString("en-IQ")} دينار` +
        (input.age >= 63
          ? ` + ${TAX_ALLOWANCE_AGE_63.toLocaleString("en-IQ")} لتجاوز 63.`
          : ".") +
        (input.children > 0
          ? " (سماح الأولاد يُحتسب مع خيار متزوج في هذا التطبيق)."
          : ""),
    );
  }

  const annualNominal = nominal * 12;
  const annualTaxableAllowances = taxableAllowancesMonthly * 12;
  const annualRetirement = retirementMonthly * 12;
  const annualGrossTaxableIncome =
    annualNominal + annualTaxableAllowances - annualRetirement;
  const taxableAnnual = Math.max(0, annualGrossTaxableIncome - annualExemption);
  const annualTax = Math.round(taxOnAnnualTaxable(taxableAnnual));
  const taxMonthly = Math.round(annualTax / 12);

  taxSteps.push(
    {
      id: "annual-nominal",
      label: "الراتب الاسمي السنوي",
      amountIqd: annualNominal,
    },
    {
      id: "annual-taxable-allowances",
      label: "المخصصات الخاضعة سنوياً (فوق إعفاء 30%)",
      amountIqd: annualTaxableAllowances,
    },
    {
      id: "annual-retirement",
      label: "طرح التوقيفات التقاعدية السنوية",
      amountIqd: -annualRetirement,
    },
    {
      id: "annual-exemption",
      label: "طرح السماح القانوني السنوي",
      amountIqd: -annualExemption,
    },
    {
      id: "taxable-annual",
      label: "الدخل السنوي الخاضع للضريبة",
      amountIqd: taxableAnnual,
    },
    {
      id: "annual-tax",
      label: "ضريبة الدخل السنوية (شرائح 3%/5%/10%/15%)",
      amountIqd: annualTax,
    },
    {
      id: "monthly-tax",
      label: "ضريبة الدخل الشهرية",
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
    taxableAllowancesMonthlyIqd: taxableAllowancesMonthly,
    exemptAllowancesMonthlyIqd: exemptAllowancesMonthly,
    taxSteps,
    lines,
    notes,
  };
}
