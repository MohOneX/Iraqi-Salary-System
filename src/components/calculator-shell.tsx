"use client";

import { useEffect, useState } from "react";
import { SalaryCalculator } from "@/components/salary-calculator";

export function CalculatorShell() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="rounded-[1.75rem] border border-[color:var(--line)] bg-white/80 p-8 text-center text-[color:var(--ink-soft)]">
        جاري تحميل الحاسبة…
      </div>
    );
  }

  return <SalaryCalculator />;
}
