/**
 * الاستقطاعات التلقائية من راتب الموظف العراقي
 *
 * - التوقيفات التقاعدية: المادة 17 من قانون التقاعد الموحد رقم 9 لسنة 2014
 *   (10% من الراتب الوظيفي يتحملها الموظف — الراتب الوظيفي = الاسمي بدون مخصصات)
 * - ضريبة الدخل: قانون ضريبة الدخل رقم 113 لسنة 1982 + تعليمات الاستقطاع المباشر رقم 1 لسنة 2007
 */

export const EMPLOYEE_RETIREMENT_RATE = 0.1;
export const ALLOWANCE_TAX_EXEMPTION_RATE = 0.3;

/** سماحات سنوية (تعليمات الاستقطاع المباشر) */
export const TAX_ALLOWANCE_SINGLE = 2_500_000;
export const TAX_ALLOWANCE_MARRIED = 4_500_000;
export const TAX_ALLOWANCE_PER_CHILD = 200_000;
export const TAX_ALLOWANCE_AGE_63 = 300_000;

/** شرائح سنوية بعد السماح */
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
  lines: DeductionLine[];
  notes: string[];
}

function taxOnAnnualTaxable(taxable: number): number {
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

export function annualPersonalExemption(input: {
  married: boolean;
  children: number;
  age: number;
}): number {
  let exemption = input.married ? TAX_ALLOWANCE_MARRIED : TAX_ALLOWANCE_SINGLE;
  if (input.married || input.children > 0) {
    exemption += Math.max(0, Math.floor(input.children)) * TAX_ALLOWANCE_PER_CHILD;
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
  const nominal = Math.max(0, input.nominalIqd);
  const allowances = Math.max(0, input.allowancesTotalIqd);
  const grossMonthly = nominal + allowances;

  const retirementMonthly = Math.round(nominal * EMPLOYEE_RETIREMENT_RATE);
  notes.push(
    "التوقيفات التقاعدية: 10% من الراتب الوظيفي (الاسمي بدون مخصصات) يتحملها الموظف — المادة 17 من قانون التقاعد الموحد.",
  );

  const exemptAllowancesMonthly = Math.min(
    allowances,
    Math.round(nominal * ALLOWANCE_TAX_EXEMPTION_RATE),
  );
  const taxableAllowancesMonthly = Math.max(
    0,
    allowances - exemptAllowancesMonthly,
  );
  notes.push(
    "مخصصات القطاع العام: يُعفى ما لا يزيد على 30% من الراتب الشهري من الضريبة، وما زاد يخضع لها — تعليمات الاستقطاع المباشر.",
  );

  const annualExemption = annualPersonalExemption({
    married: input.married,
    children: input.children,
    age: input.age,
  });
  notes.push(
    input.married
      ? `السماح القانوني السنوي للمتزوج: ${TAX_ALLOWANCE_MARRIED.toLocaleString("en-IQ")} دينار` +
          (input.children > 0
            ? ` + ${TAX_ALLOWANCE_PER_CHILD.toLocaleString("en-IQ")} عن كل ولد.`
            : ".")
      : `السماح القانوني السنوي للأعزب: ${TAX_ALLOWANCE_SINGLE.toLocaleString("en-IQ")} دينار.`,
  );

  const annualTaxableBase =
    nominal * 12 +
    taxableAllowancesMonthly * 12 -
    retirementMonthly * 12;
  const taxableAnnual = Math.max(0, annualTaxableBase - annualExemption);
  const annualTax = Math.round(taxOnAnnualTaxable(taxableAnnual));
  const taxMonthly = Math.round(annualTax / 12);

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
    lines,
    notes,
  };
}
