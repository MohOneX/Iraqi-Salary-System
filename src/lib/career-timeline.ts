/**
 * مسار الدرجة/المرتبة دون كتب الشكر — لتقدير مواعيد العلاوة والترفيع الطبيعية.
 */

import {
  advanceOneYear,
  EmployeeState,
  formatIqd,
  getGradeName,
  getNominalSalary,
} from "./calculations";
import { GradeId } from "./salary-data";

export interface TimelineNode {
  id: string;
  kind: "current" | "allowance" | "promotion";
  title: string;
  grade: GradeId;
  stage: number;
  nominalIqd: number;
  /** سنوات من الآن (تقريبي) */
  yearsFromNow: number;
  /** أشهر إضافية بعد السنوات الكاملة */
  extraMonths: number;
  whenLabel: string;
  detail: string;
}

export interface CareerTimeline {
  nodes: TimelineNode[];
  naturalCurrent: { grade: GradeId; stage: number; nominalIqd: number };
  notes: string[];
}

function whenLabel(years: number, months: number): string {
  if (years <= 0 && months <= 0) return "الآن";
  if (years <= 0) return `خلال ${formatIqd(months)} شهراً`;
  if (months <= 0) {
    return years === 1 ? "خلال سنة" : `خلال ${formatIqd(years)} سنوات`;
  }
  return `خلال ${formatIqd(years)} سنة و${formatIqd(months)} شهراً`;
}

/**
 * يبني خطاً زمنياً بيانياً: الوضع الحالي بدون كتب شكر، ثم العلاوة التالية، ثم الترفيع التالي.
 */
export function buildNaturalCareerTimeline(input: {
  naturalState: EmployeeState;
  /** كسور السنة حتى ذكرى التعيين التالية (0–1)، لتحسين التوقيت */
  fractionToNextAnniversary?: number;
}): CareerTimeline {
  const notes: string[] = [];
  const start = { ...input.naturalState };
  const frac = Math.min(0.99, Math.max(0, input.fractionToNextAnniversary ?? 0));
  const monthsFrac = Math.round(frac * 12);

  const naturalCurrent = {
    grade: start.grade,
    stage: start.stage,
    nominalIqd: getNominalSalary(start.grade, start.stage),
  };

  const nodes: TimelineNode[] = [
    {
      id: "now",
      kind: "current",
      title: "الآن",
      grade: start.grade,
      stage: start.stage,
      nominalIqd: naturalCurrent.nominalIqd,
      yearsFromNow: 0,
      extraMonths: 0,
      whenLabel: "الآن",
      detail: `الدرجة ${getGradeName(start.grade)} — المرتبة ${formatIqd(start.stage)}`,
    },
  ];

  notes.push(
    "المسار أدناه يفترض الاستحقاق دون كتب شكر (علاوة سنوية وترفيع عند اكتمال المدة).",
  );

  let cursor = { ...start };
  let yearsSimulated = 0;
  let foundAllowance: TimelineNode | null = null;
  let foundPromotion: TimelineNode | null = null;
  const canPromoteFurther = start.grade > 1;

  for (let i = 0; i < 20; i++) {
    const { next, event } = advanceOneYear(cursor);
    yearsSimulated += 1;
    cursor = next;

    const label =
      yearsSimulated === 1
        ? monthsFrac > 0
          ? `خلال ${formatIqd(monthsFrac)} شهراً`
          : "خلال سنة"
        : whenLabel(yearsSimulated, 0);

    if (event === "علاوة" && !foundAllowance) {
      foundAllowance = {
        id: "next-allowance",
        kind: "allowance",
        title: "العلاوة التالية",
        grade: next.grade,
        stage: next.stage,
        nominalIqd: getNominalSalary(next.grade, next.stage),
        yearsFromNow: yearsSimulated === 1 ? 0 : yearsSimulated - 1,
        extraMonths: yearsSimulated === 1 ? Math.max(monthsFrac, 1) : 0,
        whenLabel: label,
        detail: `الدرجة ${getGradeName(next.grade)} — المرتبة ${formatIqd(next.stage)}`,
      };
    }

    if (event === "ترفيع" && !foundPromotion) {
      foundPromotion = {
        id: "next-promotion",
        kind: "promotion",
        title: "الترفيع التالي",
        grade: next.grade,
        stage: next.stage,
        nominalIqd: getNominalSalary(next.grade, next.stage),
        yearsFromNow: yearsSimulated === 1 ? 0 : yearsSimulated - 1,
        extraMonths: yearsSimulated === 1 ? Math.max(monthsFrac, 1) : 0,
        whenLabel: label,
        detail: `الدرجة ${getGradeName(next.grade)} — المرتبة ${formatIqd(next.stage)}`,
      };
      if (!foundAllowance) {
        const afterPromo = advanceOneYear(next);
        if (afterPromo.event === "علاوة") {
          foundAllowance = {
            id: "next-allowance",
            kind: "allowance",
            title: "العلاوة التالية",
            grade: afterPromo.next.grade,
            stage: afterPromo.next.stage,
            nominalIqd: getNominalSalary(
              afterPromo.next.grade,
              afterPromo.next.stage,
            ),
            yearsFromNow: yearsSimulated,
            extraMonths: yearsSimulated === 1 ? monthsFrac : 0,
            whenLabel: whenLabel(yearsSimulated, monthsFrac),
            detail: `الدرجة ${getGradeName(afterPromo.next.grade)} — المرتبة ${formatIqd(afterPromo.next.stage)}`,
          };
        }
      }
    }

    if (foundAllowance && (foundPromotion || !canPromoteFurther)) break;
  }

  if (foundAllowance) nodes.push(foundAllowance);
  if (foundPromotion) nodes.push(foundPromotion);

  if (!foundAllowance && start.stage >= 11 && start.grade === 1) {
    notes.push("وصلت أعلى مرتبة في الدرجة الأولى؛ لا علاوة أو ترفيع إضافي على السلم.");
  }

  return { nodes, naturalCurrent, notes };
}

/** كسور السنة المتبقية حتى ذكرى التعيين التالية */
export function fractionToNextHireAnniversary(
  hireDate: Date,
  asOf: Date,
): number {
  const anniversary = new Date(
    asOf.getFullYear(),
    hireDate.getMonth(),
    hireDate.getDate(),
  );
  if (anniversary <= asOf) {
    anniversary.setFullYear(anniversary.getFullYear() + 1);
  }
  const ms = anniversary.getTime() - asOf.getTime();
  const yearMs = 365.25 * 24 * 60 * 60 * 1000;
  return Math.min(0.999, Math.max(0.02, ms / yearMs));
}
