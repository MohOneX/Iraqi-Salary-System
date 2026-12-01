"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  approximateLast36Months,
  calculateFiveYearLeave,
  calculatePension,
  formatIqd,
  getGradeName,
  getNominalSalary,
  LeaveOption,
  projectCareer,
  yearlyIncome,
  yearsUntilMandatoryRetirement,
} from "@/lib/calculations";
import {
  EARLY_RETIRE_AGE,
  EARLY_RETIRE_SERVICE,
  GradeId,
  LEGAL_NOTES,
  MANDATORY_RETIREMENT_AGE,
  MIN_PENSION_AGE,
  MIN_PENSION_SERVICE_YEARS,
  SALARY_SCALE,
} from "@/lib/salary-data";

function Money({
  label,
  amount,
  hint,
  emphasis = false,
}: {
  label: string;
  amount: number;
  hint?: string;
  emphasis?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-[color:var(--line)] bg-white/70 p-4 backdrop-blur-sm ${
        emphasis ? "shadow-[0_12px_40px_rgba(11,61,46,0.12)]" : ""
      }`}
    >
      <p className="text-sm text-[color:var(--ink-soft)]">{label}</p>
      <p
        className={`mt-1 font-bold tracking-tight text-[color:var(--ink)] ${
          emphasis ? "text-3xl sm:text-4xl" : "text-2xl"
        }`}
      >
        {formatIqd(amount)}
        <span className="mr-2 text-base font-medium text-[color:var(--ink-soft)]">
          دينار
        </span>
      </p>
      {hint ? (
        <p className="mt-2 text-xs leading-relaxed text-[color:var(--ink-soft)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function NumberStepper({
  label,
  value,
  min,
  max,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label className="text-base text-[color:var(--ink)]">{label}</Label>
        <span className="rounded-full bg-[color:var(--leaf-soft)] px-3 py-1 text-sm font-semibold text-[color:var(--leaf)]">
          {value}
          {suffix ? ` ${suffix}` : ""}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-12 w-12 shrink-0 rounded-xl border-[color:var(--line)] text-xl"
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`إنقاص ${label}`}
        >
          −
        </Button>
        <Slider
          min={min}
          max={max}
          step={1}
          value={[value]}
          onValueChange={(v) => {
            const next = Array.isArray(v) ? v[0] : v;
            if (typeof next === "number") onChange(next);
          }}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-12 w-12 shrink-0 rounded-xl border-[color:var(--line)] text-xl"
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={`زيادة ${label}`}
        >
          +
        </Button>
      </div>
    </div>
  );
}

export function SalaryCalculator() {
  const [grade, setGrade] = useState<GradeId>(7);
  const [stage, setStage] = useState(1);
  const [yearsInGrade, setYearsInGrade] = useState(0);
  const [totalService, setTotalService] = useState(5);
  const [age, setAge] = useState(30);
  const [futureYears, setFutureYears] = useState(5);
  const [retireInYears, setRetireInYears] = useState(0);
  const [leaveOption, setLeaveOption] = useState<LeaveOption>("five");
  const [showScale, setShowScale] = useState(false);

  const currentMonthly = getNominalSalary(grade, stage);
  const currentYearly = yearlyIncome(currentMonthly);

  const startState = useMemo(
    () => ({
      grade,
      stage,
      yearsInGrade,
      totalServiceYears: totalService,
      age,
    }),
    [grade, stage, yearsInGrade, totalService, age],
  );

  const future = useMemo(
    () => projectCareer(startState, futureYears),
    [startState, futureYears],
  );
  const futureEnd = future[future.length - 1]!;

  const yearsToMandatory = yearsUntilMandatoryRetirement(age);
  const effectiveRetireYears =
    retireInYears > 0 ? retireInYears : yearsToMandatory;

  const retirePath = useMemo(
    () => projectCareer(startState, effectiveRetireYears),
    [startState, effectiveRetireYears],
  );
  const retireEnd = retirePath[retirePath.length - 1]!;
  const pension = useMemo(
    () =>
      calculatePension(
        {
          grade: retireEnd.grade,
          stage: retireEnd.stage,
          yearsInGrade: 0,
          totalServiceYears: retireEnd.totalServiceYears,
          age: retireEnd.age,
        },
        approximateLast36Months(retirePath),
      ),
    [retireEnd, retirePath],
  );

  const leave = useMemo(
    () => calculateFiveYearLeave(currentMonthly, totalService, leaveOption),
    [currentMonthly, totalService, leaveOption],
  );

  const gradeMeta = SALARY_SCALE.find((g) => g.id === grade)!;

  return (
    <div className="space-y-10">
      <section className="reveal-up rounded-[1.75rem] border border-[color:var(--line)] bg-white/75 p-5 shadow-[0_20px_60px_rgba(20,40,30,0.08)] backdrop-blur-md sm:p-8">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge className="bg-[color:var(--leaf)] text-white hover:bg-[color:var(--leaf)]">
            الخطوة 1
          </Badge>
          <h2 className="text-xl font-bold text-[color:var(--ink)] sm:text-2xl">
            أدخل بياناتك الوظيفية
          </h2>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <Label className="text-base">اضغط على درجتك الوظيفية</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {SALARY_SCALE.map((g) => {
                const active = grade === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGrade(g.id)}
                    className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                      active
                        ? "border-[color:var(--leaf)] bg-[color:var(--leaf)] text-white shadow-md"
                        : "border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[color:var(--leaf)]"
                    }`}
                  >
                    الدرجة {g.nameAr}
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-[color:var(--ink-soft)]">
              العلاوة السنوية: {formatIqd(gradeMeta.allowance * 1000)} دينار —
              مدة الترفيع: {gradeMeta.promotionYears} سنوات — يبدأ الراتب من{" "}
              {formatIqd(gradeMeta.stages[0]! * 1000)} دينار
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <NumberStepper
              label="المرتبة داخل الدرجة"
              value={stage}
              min={1}
              max={11}
              onChange={setStage}
            />
            <NumberStepper
              label="سنوات خدمتك في هذه الدرجة"
              value={yearsInGrade}
              min={0}
              max={15}
              onChange={setYearsInGrade}
              suffix="سنة"
            />
            <NumberStepper
              label="إجمالي سنوات الخدمة"
              value={totalService}
              min={0}
              max={45}
              onChange={setTotalService}
              suffix="سنة"
            />
            <NumberStepper
              label="عمرك الحالي"
              value={age}
              min={18}
              max={70}
              onChange={setAge}
              suffix="سنة"
            />
          </div>

          <div className="rounded-2xl bg-[color:var(--sand)] p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
            لا تحتاج معرفة تقنية: اختر درجتك كما في أمر التعيين أو قسيمة الراتب،
            ثم حرّك الأرقام الكبيرة بأزرار (+) و (−). النتائج تتحدث فوراً.
          </div>
        </div>
      </section>

      <section className="reveal-up delay-1">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge className="bg-[color:var(--river)] text-white hover:bg-[color:var(--river)]">
            الخطوة 2
          </Badge>
          <h2 className="text-xl font-bold text-[color:var(--ink)] sm:text-2xl">
            ماذا تريد أن تعرف؟
          </h2>
        </div>

        <Tabs defaultValue="now" className="w-full">
          <TabsList className="mb-5 grid h-auto w-full grid-cols-2 gap-2 bg-transparent p-0 sm:grid-cols-4">
            {(
              [
                ["now", "راتبي الآن"],
                ["future", "بعد سنوات"],
                ["retire", "التقاعد"],
                ["leave", "إجازة 5 سنوات"],
              ] as const
            ).map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="rounded-xl border border-[color:var(--line)] bg-white/80 py-3 text-sm data-[state=active]:border-[color:var(--leaf)] data-[state=active]:bg-[color:var(--leaf)] data-[state=active]:text-white sm:text-base"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="now" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Money
                label="راتبك الاسمي الشهري"
                amount={currentMonthly}
                emphasis
                hint={`الدرجة ${getGradeName(grade)} — المرتبة ${stage}`}
              />
              <Money
                label="دخلك السنوي من الراتب الاسمي"
                amount={currentYearly}
                hint="الشهر × 12 (بدون مخصصات)"
              />
            </div>
            <p className="text-sm leading-7 text-[color:var(--ink-soft)]">
              {LEGAL_NOTES.allowancesNote}
            </p>
          </TabsContent>

          <TabsContent value="future" className="space-y-5">
            <NumberStepper
              label="كم سنة تريد أن تتطلع للمستقبل؟"
              value={futureYears}
              min={1}
              max={30}
              onChange={setFutureYears}
              suffix="سنة"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Money
                label={`راتبك بعد ${futureYears} سنة`}
                amount={futureEnd.monthlySalaryIqd}
                emphasis
                hint={`الدرجة ${getGradeName(futureEnd.grade)} — المرتبة ${futureEnd.stage}`}
              />
              <Money
                label="الدخل السنوي المتوقع"
                amount={yearlyIncome(futureEnd.monthlySalaryIqd)}
              />
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[color:var(--line)] bg-white/70">
              <table className="min-w-full text-sm">
                <thead className="bg-[color:var(--sand)] text-[color:var(--ink)]">
                  <tr>
                    <th className="px-3 py-3 text-right font-semibold">السنة</th>
                    <th className="px-3 py-3 text-right font-semibold">الدرجة</th>
                    <th className="px-3 py-3 text-right font-semibold">المرتبة</th>
                    <th className="px-3 py-3 text-right font-semibold">الراتب</th>
                    <th className="px-3 py-3 text-right font-semibold">حدث</th>
                  </tr>
                </thead>
                <tbody>
                  {future.map((row) => (
                    <tr
                      key={row.yearOffset}
                      className="border-t border-[color:var(--line)]"
                    >
                      <td className="px-3 py-2">
                        {row.yearOffset === 0
                          ? "الآن"
                          : `بعد ${formatIqd(row.yearOffset)}`}
                      </td>
                      <td className="px-3 py-2">{getGradeName(row.grade)}</td>
                      <td className="px-3 py-2">{formatIqd(row.stage)}</td>
                      <td className="px-3 py-2">
                        {formatIqd(row.monthlySalaryIqd)}
                      </td>
                      <td className="px-3 py-2 text-[color:var(--leaf)]">
                        {row.event ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm leading-7 text-[color:var(--ink-soft)]">
              المسار تقديري: يفترض منح العلاوة السنوية والترفيع عند استحقاق المدة.
              الترفيع الفعلي يعتمد على توفر الدرجة الشاغرة وموافقة الدائرة.
            </p>
          </TabsContent>

          <TabsContent value="retire" className="space-y-5">
            <div className="rounded-2xl bg-[color:var(--sand)] p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
              السن القانونية للتقاعد الوجوبي:{" "}
              <strong className="text-[color:var(--ink)]">
                {MANDATORY_RETIREMENT_AGE} سنة
              </strong>
              . يمكنك طلب التقاعد مبكراً إذا بلغ عمرك {EARLY_RETIRE_AGE} أو خدمتك{" "}
              {EARLY_RETIRE_SERVICE} سنة. الراتب التقاعدي يُصرف عادة بعد خدمة{" "}
              {MIN_PENSION_SERVICE_YEARS} سنة وعمر {MIN_PENSION_AGE} سنة.
            </div>

            <NumberStepper
              label="متى تريد التقاعد؟ (0 = عند السن القانونية)"
              value={retireInYears}
              min={0}
              max={Math.max(yearsToMandatory, 40)}
              onChange={setRetireInYears}
              suffix="سنة من الآن"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Money
                label="آخر راتب اسمي قبل التقاعد"
                amount={pension.lastSalaryIqd}
                hint={`بعد ${effectiveRetireYears} سنة — عمر تقريبي ${retireEnd.age} وخدمة ${retireEnd.totalServiceYears}`}
              />
              <Money
                label="الراتب التقاعدي الشهري التقديري"
                amount={pension.monthlyPensionIqd}
                emphasis
                hint="معدل آخر 36 شهراً × 2.5% × سنوات الخدمة"
              />
              <Money
                label="الدخل التقاعدي السنوي"
                amount={yearlyIncome(pension.monthlyPensionIqd)}
              />
              <Money
                label="معدل الراتب المستخدم"
                amount={pension.averageSalaryIqd}
              />
            </div>

            <ul className="space-y-2 rounded-2xl border border-[color:var(--line)] bg-white/70 p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
              {pension.notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--river)]" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="leave" className="space-y-5">
            <div className="rounded-2xl bg-[color:var(--sand)] p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
              {LEGAL_NOTES.leaveLaw}. يشترط أن تكون على الملاك الدائم ولديك خدمة
              فعلية لا تقل عن سنتين.
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant={leaveOption === "five" ? "default" : "outline"}
                className={`h-auto rounded-xl py-4 text-base ${
                  leaveOption === "five"
                    ? "bg-[color:var(--leaf)] hover:bg-[color:var(--leaf)]"
                    : "border-[color:var(--line)]"
                }`}
                onClick={() => setLeaveOption("five")}
              >
                5 سنوات براتب اسمي كامل
              </Button>
              <Button
                type="button"
                variant={
                  leaveOption === "five_plus_renewal" ? "default" : "outline"
                }
                className={`h-auto rounded-xl py-4 text-base ${
                  leaveOption === "five_plus_renewal"
                    ? "bg-[color:var(--leaf)] hover:bg-[color:var(--leaf)]"
                    : "border-[color:var(--line)]"
                }`}
                onClick={() => setLeaveOption("five_plus_renewal")}
              >
                5 سنوات + تجديد بنصف الراتب
              </Button>
            </div>

            {!leave.eligible ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
                خدمتك الحالية أقل من سنتين، لذلك قد لا تستحق الإجازة بعد. غيّر
                إجمالي سنوات الخدمة إن كانت بياناتك مختلفة.
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Money
                label="الراتب الشهري خلال السنوات الخمس الأولى"
                amount={leave.monthlyDuringLeaveIqd}
                emphasis
              />
              {leaveOption === "five_plus_renewal" ? (
                <Money
                  label="الراتب الشهري خلال مدة التجديد"
                  amount={leave.monthlyDuringRenewalIqd}
                  hint="نصف الراتب الاسمي"
                />
              ) : (
                <Money
                  label="مجموع ما يُصرف خلال الإجازة"
                  amount={leave.totalPaidOverLeaveIqd}
                />
              )}
              {leaveOption === "five_plus_renewal" ? (
                <Money
                  label="مجموع ما يُصرف خلال 10 سنوات"
                  amount={leave.totalPaidOverLeaveIqd}
                />
              ) : null}
            </div>

            <ul className="space-y-2 rounded-2xl border border-[color:var(--line)] bg-white/70 p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
              {leave.notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--gold)]" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </section>

      <section className="reveal-up delay-2 rounded-[1.75rem] border border-[color:var(--line)] bg-white/70 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[color:var(--ink)]">
            جدول سلم الرواتب المعتمد
          </h2>
          <Button
            type="button"
            variant="outline"
            className="rounded-xl border-[color:var(--line)]"
            onClick={() => setShowScale((v) => !v)}
          >
            {showScale ? "إخفاء الجدول" : "عرض الجدول الكامل"}
          </Button>
        </div>
        <p className="mt-3 text-sm leading-7 text-[color:var(--ink-soft)]">
          {LEGAL_NOTES.dataNote}
        </p>

        {showScale ? (
          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[color:var(--leaf)] text-white">
                  <th className="px-3 py-3 text-right">الدرجة</th>
                  <th className="px-3 py-3 text-right">العلاوة</th>
                  <th className="px-3 py-3 text-right">الترفيع</th>
                  {Array.from({ length: 11 }, (_, i) => (
                    <th key={i} className="px-2 py-3 text-right">
                      م{i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SALARY_SCALE.map((g, idx) => (
                  <tr
                    key={g.id}
                    className={
                      idx % 2 === 0
                        ? "bg-[color:var(--sand)]"
                        : "bg-[color:var(--leaf-soft)]"
                    }
                  >
                    <td className="px-3 py-2 font-semibold">{g.nameAr}</td>
                    <td className="px-3 py-2">{formatIqd(g.allowance)}</td>
                    <td className="px-3 py-2">{formatIqd(g.promotionYears)}</td>
                    {g.stages.map((s, i) => (
                      <td key={i} className="px-2 py-2">
                        {formatIqd(s)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-[color:var(--ink-soft)]">
              الأرقام في الجدول بألف دينار عراقي (مثلاً 910 = 910,000 دينار).
            </p>
          </div>
        ) : null}
      </section>

      <section className="reveal-up delay-3 rounded-[1.75rem] border border-dashed border-[color:var(--line)] bg-[color:var(--sand)]/70 p-5 text-sm leading-7 text-[color:var(--ink-soft)] sm:p-7">
        <h2 className="mb-3 text-lg font-bold text-[color:var(--ink)]">
          المصادر القانونية المعتمدة في الحاسبة
        </h2>
        <ul className="space-y-2">
          <li>• {LEGAL_NOTES.salaryLaw}</li>
          <li>• {LEGAL_NOTES.retirementLaw}</li>
          <li>• {LEGAL_NOTES.leaveLaw}</li>
        </ul>
        <p className="mt-4">
          هذه أداة تقديرية للتوعية، ولا تغني عن قسيمة الراتب الرسمية أو قرار هيئة
          التقاعد الوطنية. المخصصات والقرارات الخاصة بالوزارة قد تغيّر الراتب
          الكلي.
        </p>
      </section>
    </div>
  );
}
