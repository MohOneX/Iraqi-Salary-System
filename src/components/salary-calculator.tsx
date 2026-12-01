"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateAllowances,
  CERTIFICATES,
  CertificateId,
  DangerId,
  ENGINEERING_OPTIONS,
  EngineeringId,
  GEO_OPTIONS,
  GeoId,
  getDangerOptionsForMinistry,
  MAX_CHILDREN,
  MINISTRIES,
  MinistryId,
  POSITIONS,
  PositionId,
  UNIVERSITY_OPTIONS,
  UniversityServiceId,
} from "@/lib/allowances";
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
  ageFromBirthDate,
  buildDateString,
  resolveFromAppointment,
} from "@/lib/career-from-appointment";
import {
  buildNaturalCareerTimeline,
  fractionToNextHireAnniversary,
} from "@/lib/career-timeline";
import { calculateDeductions } from "@/lib/deductions";
import { calculateThanksAcceleration } from "@/lib/thanks-letters";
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
import { SalaryShareCard } from "@/components/salary-share-card";

type EntryMode = "manual" | "appointment";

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
          {formatIqd(value)}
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

function ChoiceGrid<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; nameAr: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="relative z-20 space-y-3">
      <Label className="text-base">{label}</Label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onPointerDown={(e) => {
                e.preventDefault();
                onChange(opt.id);
              }}
              onClick={() => onChange(opt.id)}
              className={`pointer-events-auto relative z-20 cursor-pointer touch-manipulation rounded-xl border px-3 py-3 text-right text-sm font-semibold transition ${
                active
                  ? "border-[color:var(--leaf)] bg-[color:var(--leaf)] text-white"
                  : "border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[color:var(--leaf)]"
              }`}
            >
              {opt.nameAr}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SalaryCalculator() {
  const [entryMode, setEntryMode] = useState<EntryMode>("appointment");
  const [grade, setGrade] = useState<GradeId>(7);
  const [stage, setStage] = useState(1);
  const [yearsInGrade, setYearsInGrade] = useState(0);
  const [totalService, setTotalService] = useState(5);
  const [certificateId, setCertificateId] =
    useState<CertificateId>("bachelor");
  const [hireYear, setHireYear] = useState(2018);
  const [hireMonth, setHireMonth] = useState(1);
  const [hireDay, setHireDay] = useState(1);
  const [birthYear, setBirthYear] = useState(1994);
  const [birthMonth, setBirthMonth] = useState(6);
  const [birthDay, setBirthDay] = useState(15);
  const [pmThanks, setPmThanks] = useState(0);
  const [ministerThanks, setMinisterThanks] = useState(0);
  const [ministryId, setMinistryId] = useState<MinistryId>("general");
  const [positionId, setPositionId] = useState<PositionId>("none");
  const [geoId, setGeoId] = useState<GeoId>("governorate");
  const [dangerId, setDangerId] = useState<DangerId>("none");
  const [engineeringId, setEngineeringId] = useState<EngineeringId>("none");
  const [universityId, setUniversityId] =
    useState<UniversityServiceId>("none");
  const [married, setMarried] = useState(false);
  const [children, setChildren] = useState(0);
  const [futureYears, setFutureYears] = useState(5);
  const [retireInYears, setRetireInYears] = useState(0);
  const [leaveOption, setLeaveOption] = useState<LeaveOption>("five");
  const [showScale, setShowScale] = useState(false);
  const [asOf, setAsOf] = useState<Date | null>(null);

  useEffect(() => {
    setAsOf(new Date());
  }, []);

  const hireDateStr = buildDateString(hireYear, hireMonth, hireDay);
  const birthDateStr = buildDateString(birthYear, birthMonth, birthDay);

  const birthAge = useMemo(
    () => ageFromBirthDate(birthDateStr, asOf ?? undefined),
    [birthDateStr, asOf],
  );
  const age = birthAge.valid ? birthAge.age : 30;

  const thanksPreview = useMemo(
    () =>
      calculateThanksAcceleration({
        pmLetters: pmThanks,
        ministerLetters: ministerThanks,
        serviceYears: Math.max(totalService, 1),
      }),
    [pmThanks, ministerThanks, totalService],
  );

  const appointment = useMemo(
    () =>
      resolveFromAppointment({
        hireDateStr,
        certificateId,
        age,
        asOf: asOf ?? undefined,
        thanksMonths: thanksPreview.totalMonths,
      }),
    [hireDateStr, certificateId, age, asOf, thanksPreview.totalMonths],
  );

  const naturalAppointment = useMemo(
    () =>
      resolveFromAppointment({
        hireDateStr,
        certificateId,
        age,
        asOf: asOf ?? undefined,
        thanksMonths: 0,
      }),
    [hireDateStr, certificateId, age, asOf],
  );

  useEffect(() => {
    if (entryMode !== "appointment" || !appointment.valid) return;
    setGrade(appointment.state.grade);
    setStage(appointment.state.stage);
    setYearsInGrade(appointment.state.yearsInGrade);
    setTotalService(appointment.state.totalServiceYears);
  }, [entryMode, appointment]);

  useEffect(() => {
    const ministry = MINISTRIES.find((m) => m.id === ministryId)!;
    setDangerId(ministry.defaultDanger);
    setUniversityId(ministry.defaultUniversity);
    setEngineeringId(ministry.defaultEngineering);
  }, [ministryId]);

  const dangerOptions = useMemo(
    () => getDangerOptionsForMinistry(ministryId),
    [ministryId],
  );

  const currentMonthly = getNominalSalary(grade, stage);
  const allowances = useMemo(
    () =>
      calculateAllowances({
        nominalIqd: currentMonthly,
        certificateId,
        positionId,
        geoId,
        dangerId,
        engineeringId,
        universityId,
        ministryId,
        married,
        children,
      }),
    [
      currentMonthly,
      certificateId,
      positionId,
      geoId,
      dangerId,
      engineeringId,
      universityId,
      ministryId,
      married,
      children,
    ],
  );

  const deductions = useMemo(
    () =>
      calculateDeductions({
        nominalIqd: currentMonthly,
        allowancesTotalIqd: allowances.allowancesTotal,
        married,
        children,
        age,
      }),
    [currentMonthly, allowances.allowancesTotal, married, children, age],
  );

  const naturalTimeline = useMemo(() => {
    const naturalState =
      entryMode === "appointment" && naturalAppointment.valid
        ? naturalAppointment.state
        : {
            grade,
            stage,
            yearsInGrade,
            totalServiceYears: totalService,
            age,
          };
    const fraction =
      entryMode === "appointment" &&
      naturalAppointment.hireDate &&
      asOf
        ? fractionToNextHireAnniversary(naturalAppointment.hireDate, asOf)
        : 0.5;
    return buildNaturalCareerTimeline({
      naturalState,
      fractionToNextAnniversary: fraction,
    });
  }, [
    entryMode,
    naturalAppointment,
    grade,
    stage,
    yearsInGrade,
    totalService,
    age,
    asOf,
  ]);

  const withThanksPosition = useMemo(() => {
    if (thanksPreview.totalMonths <= 0) return null;
    if (
      entryMode === "appointment" &&
      naturalAppointment.valid &&
      (naturalAppointment.state.grade !== grade ||
        naturalAppointment.state.stage !== stage)
    ) {
      return { grade, stage };
    }
    return null;
  }, [
    thanksPreview.totalMonths,
    entryMode,
    naturalAppointment,
    grade,
    stage,
  ]);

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
  const futureAllowances = useMemo(
    () =>
      calculateAllowances({
        nominalIqd: futureEnd.monthlySalaryIqd,
        certificateId,
        positionId,
        geoId,
        dangerId,
        engineeringId,
        universityId,
        ministryId,
        married,
        children,
      }),
    [
      futureEnd.monthlySalaryIqd,
      certificateId,
      positionId,
      geoId,
      dangerId,
      engineeringId,
      universityId,
      ministryId,
      married,
      children,
    ],
  );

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
  const ministry = MINISTRIES.find((m) => m.id === ministryId)!;

  return (
    <div className="relative z-20 space-y-10 pointer-events-auto">
      <section className="reveal-up rounded-[1.75rem] border border-[color:var(--line)] bg-white/75 p-5 shadow-[0_20px_60px_rgba(20,40,30,0.08)] backdrop-blur-md sm:p-8">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge className="bg-[color:var(--leaf)] text-white hover:bg-[color:var(--leaf)]">
            الخطوة 1
          </Badge>
          <h2 className="text-xl font-bold text-[color:var(--ink)] sm:text-2xl">
            كيف تريد إدخال بياناتك؟
          </h2>
        </div>

        <div className="relative z-20 mb-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={entryMode === "appointment"}
            onPointerDown={(e) => {
              e.preventDefault();
              setEntryMode("appointment");
            }}
            onClick={() => setEntryMode("appointment")}
            className={`pointer-events-auto cursor-pointer touch-manipulation rounded-xl px-4 py-4 text-base font-semibold transition ${
              entryMode === "appointment"
                ? "bg-[color:var(--leaf)] text-white"
                : "border border-[color:var(--line)] bg-white text-[color:var(--ink)]"
            }`}
          >
            من تاريخ التعيين والشهادة
            <span className="mt-1 block text-xs font-normal opacity-90">
              التطبيق يحسب درجتك وراتبك الآن
            </span>
          </button>
          <button
            type="button"
            aria-pressed={entryMode === "manual"}
            onPointerDown={(e) => {
              e.preventDefault();
              setEntryMode("manual");
            }}
            onClick={() => setEntryMode("manual")}
            className={`pointer-events-auto cursor-pointer touch-manipulation rounded-xl px-4 py-4 text-base font-semibold transition ${
              entryMode === "manual"
                ? "bg-[color:var(--leaf)] text-white"
                : "border border-[color:var(--line)] bg-white text-[color:var(--ink)]"
            }`}
          >
            أعرف درجتي ومرتبتي
            <span className="mt-1 block text-xs font-normal opacity-90">
              أدخلها يدوياً من أمر التعيين
            </span>
          </button>
        </div>

        <div className="space-y-6">
          <ChoiceGrid
            label="شهادتك عند التعيين"
            value={certificateId}
            options={CERTIFICATES}
            onChange={setCertificateId}
          />

          {entryMode === "appointment" ? (
            <div className="space-y-4 rounded-2xl border border-[color:var(--line)] bg-[color:var(--sand)]/80 p-4">
              <Label className="text-base">تاريخ التعيين</Label>
              <p className="text-sm text-[color:var(--ink-soft)]">
                اكتب اليوم والشهر والسنة، أو استخدم التقويم.
              </p>
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <Label className="text-xs">اليوم</Label>
                  <Input
                    type="number"
                    min={1}
                    max={31}
                    value={hireDay}
                    onChange={(e) =>
                      setHireDay(
                        Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                    className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                  />
                </div>
                <div>
                  <Label className="text-xs">الشهر</Label>
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    value={hireMonth}
                    onChange={(e) =>
                      setHireMonth(
                        Math.min(12, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                    className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                  />
                </div>
                <div>
                  <Label className="text-xs">السنة</Label>
                  <Input
                    type="number"
                    min={1960}
                    max={2100}
                    value={hireYear}
                    onChange={(e) =>
                      setHireYear(
                        Math.min(
                          2100,
                          Math.max(1960, Number(e.target.value) || 2000),
                        ),
                      )
                    }
                    className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                  />
                </div>
                <div>
                  <Label className="text-xs">أو من التقويم</Label>
                  <Input
                    type="date"
                    value={hireDateStr}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (!v) return;
                      const [y, m, d] = v.split("-").map(Number);
                      if (y) setHireYear(y);
                      if (m) setHireMonth(m);
                      if (d) setHireDay(d);
                    }}
                    className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                  />
                </div>
              </div>

              {appointment.error ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  {appointment.error}
                </div>
              ) : (
                <div className="rounded-xl border border-[color:var(--leaf)]/30 bg-white p-4 text-sm leading-7 text-[color:var(--ink)]">
                  <p className="font-bold">نتيجتك الآن (تقديرية):</p>
                  <p>
                    الدرجة {getGradeName(appointment.state.grade)} — المرتبة{" "}
                    {formatIqd(appointment.state.stage)} — خدمة{" "}
                    {formatIqd(appointment.yearsOfService)} سنة
                  </p>
                  <p>
                    الراتب الاسمي: {formatIqd(appointment.nominalIqd)} دينار
                  </p>
                  {thanksPreview.totalMonths > 0 ? (
                    <p>
                      مع كتب الشكر: قدم إضافي{" "}
                      {formatIqd(thanksPreview.totalMonths)} شهراً لتسريع
                      العلاوة/الترفيع
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <Label className="text-base">اضغط على درجتك الوظيفية</Label>
                <div className="relative z-20 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {SALARY_SCALE.map((g) => {
                    const active = grade === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={active}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          setGrade(g.id);
                        }}
                        onClick={() => setGrade(g.id)}
                        className={`pointer-events-auto cursor-pointer touch-manipulation rounded-xl border px-3 py-3 text-sm font-semibold transition ${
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
                  العلاوة السنوية: {formatIqd(gradeMeta.allowance * 1000)} دينار
                  — مدة الترفيع: {formatIqd(gradeMeta.promotionYears)} سنوات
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
              </div>
            </>
          )}

          <div className="space-y-4 rounded-2xl border border-[color:var(--line)] bg-[color:var(--sand)]/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-base">تاريخ الميلاد</Label>
              <span className="rounded-full bg-[color:var(--leaf-soft)] px-3 py-1 text-sm font-semibold text-[color:var(--leaf)]">
                العمر: {birthAge.valid ? `${formatIqd(age)} سنة` : "—"}
              </span>
            </div>
            <p className="text-sm text-[color:var(--ink-soft)]">
              اكتب يوم وشهر وسنة الميلاد، أو استخدم التقويم — يُحسب عمرك تلقائياً.
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <Label className="text-xs" htmlFor="birth-day">
                  اليوم
                </Label>
                <Input
                  id="birth-day"
                  type="number"
                  min={1}
                  max={31}
                  value={birthDay}
                  onChange={(e) =>
                    setBirthDay(
                      Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                    )
                  }
                  className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                />
              </div>
              <div>
                <Label className="text-xs" htmlFor="birth-month">
                  الشهر
                </Label>
                <Input
                  id="birth-month"
                  type="number"
                  min={1}
                  max={12}
                  value={birthMonth}
                  onChange={(e) =>
                    setBirthMonth(
                      Math.min(12, Math.max(1, Number(e.target.value) || 1)),
                    )
                  }
                  className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                />
              </div>
              <div>
                <Label className="text-xs" htmlFor="birth-year">
                  السنة
                </Label>
                <Input
                  id="birth-year"
                  type="number"
                  min={1940}
                  max={2100}
                  value={birthYear}
                  onChange={(e) =>
                    setBirthYear(
                      Math.min(
                        2100,
                        Math.max(1940, Number(e.target.value) || 1990),
                      ),
                    )
                  }
                  className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                />
              </div>
              <div>
                <Label className="text-xs" htmlFor="birth-calendar">
                  أو من التقويم
                </Label>
                <Input
                  id="birth-calendar"
                  type="date"
                  value={birthDateStr}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) return;
                    const [y, m, d] = v.split("-").map(Number);
                    if (y) setBirthYear(y);
                    if (m) setBirthMonth(m);
                    if (d) setBirthDay(d);
                  }}
                  className="mt-1 h-12 rounded-xl border-[color:var(--line)] bg-white text-base"
                />
              </div>
            </div>
            {birthAge.error ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                {birthAge.error}
              </div>
            ) : null}
          </div>

          <div className="space-y-4 rounded-2xl border border-[color:var(--line)] bg-white/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-base">كتب الشكر والتقدير</Label>
              <span className="rounded-full bg-[color:var(--leaf-soft)] px-3 py-1 text-sm font-semibold text-[color:var(--leaf)]">
                قدم: {formatIqd(thanksPreview.totalMonths)} شهراً
                {thanksPreview.fullYearsAccelerated > 0
                  ? ` ≈ ${formatIqd(thanksPreview.fullYearsAccelerated)} سنة`
                  : ""}
              </span>
            </div>
            <p className="text-sm leading-7 text-[color:var(--ink-soft)]">
              كتاب شكر من <strong>رئيس الوزراء</strong> = 6 أشهر قدماً للعلاوة
              والترفيع. كتاب من <strong>الوزير أو من يخوله</strong> = شهر واحد
              (حد أقصى 3 أشهر في السنة).
            </p>
            <div className="grid gap-6 lg:grid-cols-2">
              <NumberStepper
                label="كتب شكر من رئيس مجلس الوزراء"
                value={pmThanks}
                min={0}
                max={20}
                onChange={setPmThanks}
              />
              <NumberStepper
                label="كتب شكر من الوزير / من يخوله"
                value={ministerThanks}
                min={0}
                max={30}
                onChange={setMinisterThanks}
              />
            </div>
            {entryMode === "appointment" ? (
              <p className="text-sm leading-7 text-[color:var(--ink-soft)]">
                في وضع تاريخ التعيين: تُستخدم كتب الشكر لتسريع تقدير درجتك
                ومراتبك الحالية (دون زيادة سنوات الخدمة التقاعدية).
              </p>
            ) : (
              <p className="text-sm leading-7 text-[color:var(--ink-soft)]">
                في الوضع اليدوي: أدخل درجتك الحالية كما هي في الأمر الإداري
                (غالباً محسوبة مسبقاً مع كتب الشكر). يظهر هنا مقدار القدم
                للمرجعية.
              </p>
            )}
            <ul className="space-y-1 text-sm leading-7 text-[color:var(--ink-soft)]">
              {thanksPreview.notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--gold)]" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="reveal-up delay-1 rounded-[1.75rem] border border-[color:var(--line)] bg-white/75 p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge className="bg-[color:var(--gold)] text-[color:var(--ink)] hover:bg-[color:var(--gold)]">
            الخطوة 2
          </Badge>
          <h2 className="text-xl font-bold text-[color:var(--ink)] sm:text-2xl">
            المخصصات حسب وزارتك ووضعك
          </h2>
        </div>

        <div className="space-y-6">
          <ChoiceGrid
            label="جهة العمل / الوزارة"
            value={ministryId}
            options={MINISTRIES}
            onChange={setMinistryId}
          />
          <p className="rounded-2xl bg-[color:var(--sand)] p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
            {ministry.hint}
          </p>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChoiceGrid
              label="المنصب الإشرافي"
              value={positionId}
              options={POSITIONS}
              onChange={setPositionId}
            />
            <ChoiceGrid
              label="الموقع الجغرافي"
              value={geoId}
              options={GEO_OPTIONS}
              onChange={setGeoId}
            />
            <div className="space-y-2 lg:col-span-2">
              <ChoiceGrid
                label="الخطورة المهنية (حسب وزارتك)"
                value={dangerId}
                options={dangerOptions}
                onChange={setDangerId}
              />
              {ministryId === "health" ? (
                <p className="rounded-xl bg-[color:var(--leaf-soft)] p-3 text-sm leading-7 text-[color:var(--leaf)]">
                  وزارة الصحة: الافتراضي للمهن الصحية/التمريض هو{" "}
                  <strong>100%</strong>. إن كانت قسيمتك على قرار 61 لسنة 2019
                  فاختر 80%. للأطباء المقيمين/التدرج يتوفر خيار 50%.
                </p>
              ) : null}
            </div>
            <ChoiceGrid
              label="المخصصات الهندسية"
              value={engineeringId}
              options={ENGINEERING_OPTIONS}
              onChange={setEngineeringId}
            />
            <ChoiceGrid
              label="الخدمة الجامعية"
              value={universityId}
              options={UNIVERSITY_OPTIONS}
              onChange={setUniversityId}
            />
            <div className="space-y-4">
              <Label className="text-base">الحالة الاجتماعية</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMarried(false)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold ${
                    !married
                      ? "border-[color:var(--leaf)] bg-[color:var(--leaf)] text-white"
                      : "border-[color:var(--line)] bg-white"
                  }`}
                >
                  أعزب / غير مستحق إعالة
                </button>
                <button
                  type="button"
                  onClick={() => setMarried(true)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold ${
                    married
                      ? "border-[color:var(--leaf)] bg-[color:var(--leaf)] text-white"
                      : "border-[color:var(--line)] bg-white"
                  }`}
                >
                  متزوج / مستحق إعالة
                </button>
              </div>
              <NumberStepper
                label="عدد الأطفال المستحقين (حتى 4)"
                value={children}
                min={0}
                max={MAX_CHILDREN}
                onChange={setChildren}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="reveal-up delay-2">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge className="bg-[color:var(--river)] text-white hover:bg-[color:var(--river)]">
            الخطوة 3
          </Badge>
          <h2 className="text-xl font-bold text-[color:var(--ink)] sm:text-2xl">
            النتائج
          </h2>
        </div>

        <Tabs defaultValue="now" className="w-full">
          <TabsList className="mb-5 grid h-auto w-full grid-cols-2 gap-2 bg-transparent p-0 sm:grid-cols-4">
            {(
              [
                ["now", "راتبي الكلي"],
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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Money
                label="الراتب الاسمي"
                amount={currentMonthly}
                hint={`الدرجة ${getGradeName(grade)} — المرتبة ${formatIqd(stage)}`}
              />
              <Money
                label="مجموع المخصصات"
                amount={allowances.allowancesTotal}
              />
              <Money
                label="الاستقطاعات التلقائية"
                amount={deductions.totalDeductionsMonthlyIqd}
                hint="تقاعد 10% + ضريبة دخل"
              />
              <Money
                label="صافي الراتب الشهري"
                amount={deductions.netMonthlyIqd}
                emphasis
              />
            </div>

            <SalaryShareCard
              grade={grade}
              stage={stage}
              nominalIqd={currentMonthly}
              allowanceLines={allowances.lines}
              allowancesTotal={allowances.allowancesTotal}
              deductions={deductions}
              timeline={naturalTimeline}
              withThanksPosition={withThanksPosition}
              ministryName={ministry.nameAr}
            />

            <ul className="space-y-2 rounded-2xl border border-[color:var(--line)] bg-white/70 p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
              {deductions.notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--river)]" />
                  <span>{note}</span>
                </li>
              ))}
              {allowances.notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--gold)]" />
                  <span>{note}</span>
                </li>
              ))}
              {entryMode === "appointment"
                ? appointment.notes.map((note) => (
                    <li key={note} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--leaf)]" />
                      <span>{note}</span>
                    </li>
                  ))
                : null}
            </ul>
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
                label={`الراتب الاسمي بعد ${formatIqd(futureYears)} سنة`}
                amount={futureEnd.monthlySalaryIqd}
                hint={`الدرجة ${getGradeName(futureEnd.grade)} — المرتبة ${formatIqd(futureEnd.stage)}`}
              />
              <Money
                label="الراتب الكلي المتوقع"
                amount={futureAllowances.totalSalaryIqd}
                emphasis
                hint="بافتراض بقاء نفس المخصصات"
              />
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[color:var(--line)] bg-white/70">
              <table className="min-w-full text-sm">
                <thead className="bg-[color:var(--sand)] text-[color:var(--ink)]">
                  <tr>
                    <th className="px-3 py-3 text-right font-semibold">السنة</th>
                    <th className="px-3 py-3 text-right font-semibold">الدرجة</th>
                    <th className="px-3 py-3 text-right font-semibold">المرتبة</th>
                    <th className="px-3 py-3 text-right font-semibold">
                      الاسمي
                    </th>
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
          </TabsContent>

          <TabsContent value="retire" className="space-y-5">
            <div className="rounded-2xl bg-[color:var(--sand)] p-4 text-sm leading-7 text-[color:var(--ink-soft)]">
              السن القانونية للتقاعد الوجوبي:{" "}
              <strong className="text-[color:var(--ink)]">
                {MANDATORY_RETIREMENT_AGE} سنة
              </strong>
              . للإحالة الاختيارية: عمر {EARLY_RETIRE_AGE} أو خدمة{" "}
              {EARLY_RETIRE_SERVICE} سنة. الراتب التقاعدي يُحسب من الراتب الاسمي
              (بدون مخصصات) وفق القانون.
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
                hint={`بعد ${formatIqd(effectiveRetireYears)} سنة — عمر ${formatIqd(retireEnd.age)} وخدمة ${formatIqd(retireEnd.totalServiceYears)}`}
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
                hint={
                  pension.payableNow
                    ? `مستوفٍ لشروط الصرف (عمر ${MIN_PENSION_AGE}+ وخدمة ${MIN_PENSION_SERVICE_YEARS}+)`
                    : `الصرف عادة بعد عمر ${MIN_PENSION_AGE} وخدمة ${MIN_PENSION_SERVICE_YEARS}`
                }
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
              {LEGAL_NOTES.leaveLaw}. أثناء الإجازة يُصرف عادة الراتب الاسمي فقط
              (بدون مخصصات).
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
                خدمتك الحالية أقل من سنتين، لذلك قد لا تستحق الإجازة بعد.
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
                  label="خلال مدة التجديد"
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
          </TabsContent>
        </Tabs>
      </section>

      <section className="reveal-up delay-3 rounded-[1.75rem] border border-[color:var(--line)] bg-white/70 p-5 sm:p-7">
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
                      م{formatIqd(i + 1)}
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
          </div>
        ) : null}
      </section>

      <section className="rounded-[1.75rem] border border-dashed border-[color:var(--line)] bg-[color:var(--sand)]/70 p-5 text-sm leading-7 text-[color:var(--ink-soft)] sm:p-7">
        <h2 className="mb-3 text-lg font-bold text-[color:var(--ink)]">
          المصادر القانونية
        </h2>
        <ul className="space-y-2">
          <li>• {LEGAL_NOTES.salaryLaw}</li>
          <li>• {LEGAL_NOTES.retirementLaw}</li>
          <li>
            • التوقيفات التقاعدية 10% من الراتب الوظيفي يتحملها الموظف — المادة
            17 من قانون التقاعد الموحد
          </li>
          <li>
            • ضريبة الدخل: قانون 113 لسنة 1982 وتعليمات الاستقطاع المباشر رقم 1
            لسنة 2007 (سماحات + شرائح 3%/5%/10%/15% + إعفاء مخصصات حتى 30% من
            الراتب للقطاع العام)
          </li>
          <li>• {LEGAL_NOTES.leaveLaw}</li>
          <li>
            • مخصصات الشهادة/المنصب/الموقع/الخطورة العامة والإعالة: المواد 10–14
            و16 من قانون 22 لسنة 2008
          </li>
          <li>
            • خطورة المهن الصحية: قرار مجلس الوزراء 61 لسنة 2019 (80%) وموافقة
            معلنة 2023 برفعها إلى 100% للتمريض والمهن الصحية
          </li>
          <li>• المخصصات الهندسية: قرار مجلس الوزراء 233 لسنة 2008</li>
          <li>
            • مخصص تربية مقطوع 300 ألف: تعديل قانون وزارة التربية لسنة 2025
          </li>
          <li>
            • كهرباء: تعديلات مخصصات الخطورة 2025 (فنيون حتى 75% / إداريون حتى
            70%)
          </li>
          <li>
            • كتب الشكر: رئيس الوزراء = 6 أشهر قدماً؛ الوزير/من يخوله = شهر
            (سقف 3 أشهر/سنة) — المادة 21 من قانون الانضباط رقم 14 لسنة 1991
            وإعمامات الأمانة العامة/المالية
          </li>
        </ul>
      </section>
    </div>
  );
}
