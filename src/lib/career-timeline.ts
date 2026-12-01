/**
 * مسار الدرجة/المرتبة من الوضع الحالي الفعلي (بما فيه أثر كتب الشكر إن وُجد).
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
  /** الوضع الحالي الفعلي المعروض في «الآن» */
  current: { grade: GradeId; stage: number; nominalIqd: number };
  /** موضع تقديري لو لم تُحتسب كتب الشكر */
  withoutThanks?: { grade: GradeId; stage: number; nominalIqd: number } | null;
  notes: string[];
}

function whenLabel(years: number, months: number): string {
  if (years <= 0 && months <= 0) return "الآن";
  if (years <= 0) {
    return months === 1 ? "خلال شهر" : `خلال ${formatIqd(months)} شهراً`;
  }
  if (months <= 0) {
    return years === 1 ? "خلال سنة" : `خلال ${formatIqd(years)} سنوات`;
  }
  const monthPart = months === 1 ? "شهر" : `${formatIqd(months)} شهراً`;
  return years === 1
    ? `خلال سنة و${monthPart}`
    : `خلال ${formatIqd(years)} سنة و${monthPart}`;
}

function sortKey(node: TimelineNode) {
  return node.yearsFromNow * 12 + node.extraMonths;
}

/**
 * يبني خطاً زمنياً: الوضع الحالي الفعلي → العلاوة التالية → الترفيع التالي.
 */
export function buildCareerTimeline(input: {
  currentState: EmployeeState;
  /** موضع طبيعي دون كتب شكر (للمقارنة فقط) */
  withoutThanksState?: EmployeeState | null;
  fractionToNextAnniversary?: number;
}): CareerTimeline {
  const notes: string[] = [];
  const start = { ...input.currentState };
  const frac = Math.min(0.99, Math.max(0, input.fractionToNextAnniversary ?? 0));
  const monthsFrac = Math.max(1, Math.round(frac * 12));

  const current = {
    grade: start.grade,
    stage: start.stage,
    nominalIqd: getNominalSalary(start.grade, start.stage),
  };

  let withoutThanks: CareerTimeline["withoutThanks"] = null;
  if (input.withoutThanksState) {
    const w = input.withoutThanksState;
    if (w.grade !== start.grade || w.stage !== start.stage) {
      withoutThanks = {
        grade: w.grade,
        stage: w.stage,
        nominalIqd: getNominalSalary(w.grade, w.stage),
      };
      notes.push(
        `بدون كتب الشكر كان موضعك الطبيعي: الدرجة ${getGradeName(w.grade)} — المرتبة ${formatIqd(w.stage)}.`,
      );
    }
  }

  const nodes: TimelineNode[] = [
    {
      id: "now",
      kind: "current",
      title: "الآن",
      grade: start.grade,
      stage: start.stage,
      nominalIqd: current.nominalIqd,
      yearsFromNow: 0,
      extraMonths: 0,
      whenLabel: "الآن",
      detail: `الدرجة ${getGradeName(start.grade)} — المرتبة ${formatIqd(start.stage)}`,
    },
  ];

  notes.push(
    "العلاوة والترفيع التاليان تقديران من درجتك الحالية عند اكتمال المدة.",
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

    const firstStep = yearsSimulated === 1;
    const label = firstStep
      ? whenLabel(0, monthsFrac)
      : whenLabel(yearsSimulated, 0);

    if (event === "علاوة" && !foundAllowance) {
      foundAllowance = {
        id: "next-allowance",
        kind: "allowance",
        title: "العلاوة التالية",
        grade: next.grade,
        stage: next.stage,
        nominalIqd: getNominalSalary(next.grade, next.stage),
        yearsFromNow: firstStep ? 0 : yearsSimulated,
        extraMonths: firstStep ? monthsFrac : 0,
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
        yearsFromNow: firstStep ? 0 : yearsSimulated,
        extraMonths: firstStep ? monthsFrac : 0,
        whenLabel: label,
        detail: `الدرجة ${getGradeName(next.grade)} — المرتبة ${formatIqd(next.stage)}`,
      };
    }

    if (foundAllowance && (foundPromotion || !canPromoteFurther)) break;
  }

  const future = [foundAllowance, foundPromotion]
    .filter((n): n is TimelineNode => Boolean(n))
    .sort((a, b) => sortKey(a) - sortKey(b));

  nodes.push(...future);

  if (!foundAllowance && start.stage >= 11 && start.grade === 1) {
    notes.push(
      "وصلت أعلى مرتبة في الدرجة الأولى؛ لا علاوة أو ترفيع إضافي على السلم.",
    );
  }

  return { nodes, current, withoutThanks, notes };
}

/** @deprecated استخدم buildCareerTimeline */
export const buildNaturalCareerTimeline = (
  input: {
    naturalState: EmployeeState;
    fractionToNextAnniversary?: number;
  },
) =>
  buildCareerTimeline({
    currentState: input.naturalState,
    fractionToNextAnniversary: input.fractionToNextAnniversary,
  });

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
