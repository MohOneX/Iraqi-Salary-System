"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatIqd, getGradeName, yearlyIncome } from "@/lib/calculations";
import type { AllowanceLine } from "@/lib/allowances";
import type { CareerTimeline, TimelineNode } from "@/lib/career-timeline";
import type { DeductionResult } from "@/lib/deductions";
import type { GradeId } from "@/lib/salary-data";

function nodeAccent(kind: TimelineNode["kind"]) {
  if (kind === "current") return "var(--leaf)";
  if (kind === "allowance") return "var(--river)";
  return "var(--gold)";
}

function TimelineGraphic({
  nodes,
  withoutThanks,
}: {
  nodes: TimelineNode[];
  withoutThanks?: { grade: GradeId; stage: number } | null;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-[color:var(--ink)]">
          مسار الدرجة والمرتبة
        </p>
        <span className="text-xs text-[color:var(--ink-soft)]">
          من وضعك الحالي
        </span>
      </div>

      {withoutThanks ? (
        <p className="rounded-xl bg-[color:var(--leaf-soft)] px-3 py-2 text-xs leading-6 text-[color:var(--leaf)]">
          بدون كتب الشكر كان موضعك الطبيعي: الدرجة{" "}
          {getGradeName(withoutThanks.grade)} — المرتبة{" "}
          {formatIqd(withoutThanks.stage)}.
        </p>
      ) : null}

      <div className="relative">
        <div
          className="pointer-events-none absolute top-5 bottom-5 w-px bg-[color:var(--line)]"
          style={{ insetInlineStart: "0.95rem" }}
          aria-hidden
        />
        <ol className="space-y-4">
          {nodes.map((node, index) => (
            <li key={node.id} className="relative flex gap-3">
              <div
                className="relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                style={{ background: nodeAccent(node.kind) }}
              >
                {index + 1}
              </div>
              <div className="min-w-0 flex-1 rounded-2xl border border-[color:var(--line)] bg-white px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[color:var(--ink)]">
                    {node.title}
                  </p>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      background: `color-mix(in srgb, ${nodeAccent(node.kind)} 16%, white)`,
                      color: nodeAccent(node.kind),
                    }}
                  >
                    {node.whenLabel}
                  </span>
                </div>
                <p className="mt-1 text-base font-semibold tracking-tight text-[color:var(--ink)]">
                  الدرجة {getGradeName(node.grade)} — المرتبة{" "}
                  {formatIqd(node.stage)}
                </p>
                <p className="mt-1 text-xs text-[color:var(--ink-soft)]">
                  راتب اسمي تقديري: {formatIqd(node.nominalIqd)} دينار
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function SalaryShareCard({
  grade,
  stage,
  nominalIqd,
  allowanceLines,
  allowancesTotal,
  deductions,
  timeline,
  ministryName,
}: {
  grade: GradeId;
  stage: number;
  nominalIqd: number;
  allowanceLines: AllowanceLine[];
  allowancesTotal: number;
  deductions: DeductionResult;
  timeline: CareerTimeline;
  ministryName: string;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const breakdownRows = useMemo(() => {
    const rows: {
      key: string;
      label: string;
      amount: number;
      tone?: "muted" | "deduct" | "gross" | "net";
    }[] = [
      { key: "nominal", label: "الراتب الاسمي", amount: nominalIqd },
      ...allowanceLines.map((line) => ({
        key: line.id,
        label: line.label,
        amount: line.amountIqd,
      })),
      {
        key: "gross",
        label: "المجموع قبل الاستقطاع",
        amount: deductions.grossMonthlyIqd,
        tone: "gross" as const,
      },
      {
        key: "retire",
        label: "توقيفات تقاعدية (10% من الاسمي)",
        amount: -deductions.retirementMonthlyIqd,
        tone: "deduct" as const,
      },
      {
        key: "tax",
        label: "ضريبة الدخل (استقطاع مباشر)",
        amount: -deductions.taxMonthlyIqd,
        tone: "deduct" as const,
      },
      {
        key: "net",
        label: "صافي الراتب الشهري",
        amount: deductions.netMonthlyIqd,
        tone: "net" as const,
      },
    ];
    return rows;
  }, [allowanceLines, deductions, nominalIqd]);

  const shareText = useMemo(() => {
    const lines = [
      "راتبي — كشف راتب تقديري",
      `الدرجة ${getGradeName(grade)} — المرتبة ${formatIqd(stage)}`,
      `الجهة: ${ministryName}`,
      `الراتب الاسمي: ${formatIqd(nominalIqd)} دينار`,
      `المخصصات: ${formatIqd(allowancesTotal)} دينار`,
      `المجموع قبل الاستقطاع: ${formatIqd(deductions.grossMonthlyIqd)} دينار`,
      `توقيفات تقاعدية: ${formatIqd(deductions.retirementMonthlyIqd)} دينار`,
      `ضريبة الدخل: ${formatIqd(deductions.taxMonthlyIqd)} دينار`,
      `صافي الراتب: ${formatIqd(deductions.netMonthlyIqd)} دينار`,
      `الدخل السنوي الصافي: ${formatIqd(yearlyIncome(deductions.netMonthlyIqd))} دينار`,
      "",
      "المسار بدون كتب شكر:",
      ...timeline.nodes.map(
        (n) =>
          `• ${n.title}: الدرجة ${getGradeName(n.grade)} — المرتبة ${formatIqd(n.stage)} (${n.whenLabel})`,
      ),
      "",
      "تقدير وفق القوانين النافذة — ليس بديلاً عن أمر إداري رسمي.",
    ];
    return lines.join("\n");
  }, [
    allowancesTotal,
    deductions,
    grade,
    ministryName,
    nominalIqd,
    stage,
    timeline.nodes,
  ]);

  async function handleShare() {
    setShareStatus(null);
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "راتبي — كشف الراتب",
          text: shareText,
        });
        setShareStatus("تمت المشاركة.");
        return;
      }
      await navigator.clipboard.writeText(shareText);
      setShareStatus("نُسخ الكشف للحافظة — يمكنك لصقه ومشاركته.");
    } catch {
      try {
        await navigator.clipboard.writeText(shareText);
        setShareStatus("نُسخ الكشف للحافظة.");
      } catch {
        setShareStatus("تعذرت المشاركة من هذا المتصفح.");
      }
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setShareStatus("نُسخ الكشف للحافظة.");
    } catch {
      setShareStatus("تعذر النسخ.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={handleShare}
          className="rounded-xl bg-[color:var(--leaf)] px-5 text-white hover:bg-[color:var(--leaf)]/90"
        >
          مشاركة الكشف
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleCopy}
          className="rounded-xl border-[color:var(--line)]"
        >
          نسخ النص
        </Button>
        {shareStatus ? (
          <span className="text-sm text-[color:var(--ink-soft)]">
            {shareStatus}
          </span>
        ) : null}
      </div>

      <article
        ref={cardRef}
        className="overflow-hidden rounded-[1.75rem] border border-[color:var(--line)] bg-[linear-gradient(165deg,#f7faf6_0%,#ffffff_42%,#eef6f2_100%)] shadow-[0_24px_60px_rgba(15,92,69,0.1)]"
      >
        <header className="relative border-b border-[color:var(--line)] bg-[color:var(--leaf)] px-5 py-6 text-white sm:px-7">
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              background:
                "radial-gradient(circle at 12% 20%, rgba(196,163,90,0.55), transparent 42%), radial-gradient(circle at 88% 0%, rgba(31,111,139,0.45), transparent 40%)",
            }}
            aria-hidden
          />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-heading)] text-3xl font-bold tracking-wide">
                راتبي
              </p>
              <p className="mt-1 text-sm text-white/85">
                كشف راتب تقديري — {ministryName}
              </p>
            </div>
            <div className="rounded-2xl bg-white/12 px-4 py-3 text-left backdrop-blur-sm">
              <p className="text-xs text-white/75">الدرجة — المرتبة</p>
              <p className="text-lg font-bold">
                {getGradeName(grade)} — {formatIqd(stage)}
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[color:var(--line)] bg-white/90 p-4">
                <p className="text-xs text-[color:var(--ink-soft)]">
                  صافي الراتب الشهري
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-[color:var(--leaf)]">
                  {formatIqd(deductions.netMonthlyIqd)}
                  <span className="mr-2 text-sm font-medium text-[color:var(--ink-soft)]">
                    دينار
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-[color:var(--line)] bg-white/90 p-4">
                <p className="text-xs text-[color:var(--ink-soft)]">
                  الدخل السنوي الصافي
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[color:var(--ink)]">
                  {formatIqd(yearlyIncome(deductions.netMonthlyIqd))}
                  <span className="mr-2 text-sm font-medium text-[color:var(--ink-soft)]">
                    دينار
                  </span>
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/95">
              <table className="min-w-full text-sm">
                <thead className="bg-[color:var(--sand)]">
                  <tr>
                    <th className="px-3 py-3 text-right font-semibold">البند</th>
                    <th className="px-3 py-3 text-left font-semibold">المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdownRows.map((row) => (
                    <tr
                      key={row.key}
                      className={`border-t border-[color:var(--line)] ${
                        row.tone === "net"
                          ? "bg-[color:var(--leaf-soft)] font-bold text-[color:var(--leaf)]"
                          : row.tone === "gross"
                            ? "font-semibold"
                            : ""
                      }`}
                    >
                      <td className="px-3 py-2.5">{row.label}</td>
                      <td
                        className={`px-3 py-2.5 text-left tabular-nums ${
                          row.tone === "deduct"
                            ? "text-red-700"
                            : row.tone === "net"
                              ? "text-[color:var(--leaf)]"
                              : ""
                        }`}
                      >
                        {formatIqd(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <details className="rounded-2xl border border-[color:var(--line)] bg-white/95 p-4">
              <summary className="cursor-pointer text-sm font-bold text-[color:var(--ink)]">
                تفاصيل احتساب ضريبة الدخل
              </summary>
              <div className="mt-3 space-y-2 text-xs leading-6 text-[color:var(--ink-soft)]">
                <p>
                  إعفاء مخصصات: {formatIqd(deductions.exemptAllowancesMonthlyIqd)}{" "}
                  شهرياً (حد 30% من الاسمي) — الخاضع منها{" "}
                  {formatIqd(deductions.taxableAllowancesMonthlyIqd)} شهرياً.
                </p>
                <ul className="space-y-1">
                  {deductions.taxSteps.map((step) => (
                    <li
                      key={step.id}
                      className="flex items-start justify-between gap-3 border-t border-[color:var(--line)]/70 pt-1"
                    >
                      <span>{step.label}</span>
                      <span className="shrink-0 tabular-nums font-semibold text-[color:var(--ink)]">
                        {formatIqd(step.amountIqd)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </div>

          <div className="rounded-2xl border border-[color:var(--line)] bg-white/90 p-4">
            <TimelineGraphic
              nodes={timeline.nodes}
              withoutThanks={timeline.withoutThanks}
            />
          </div>
        </div>

        <footer className="space-y-2 border-t border-[color:var(--line)] bg-white/70 px-5 py-4 text-xs leading-6 text-[color:var(--ink-soft)] sm:px-7">
          <p>
            الاستقطاعات تلقائية: توقيفات تقاعدية 10% (المادة 17 — قانون التقاعد
            الموحد) وضريبة دخل وفق تعليمات الاستقطاع المباشر بعد السماح القانوني
            وإعفاء 30% من المخصصات.
          </p>
          {timeline.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </footer>
      </article>
    </div>
  );
}
