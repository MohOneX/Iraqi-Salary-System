# Iraqi Salary System (راتبي)

Arabic web app for estimating Iraqi civil-service salaries: nominal pay from appointment date or grade, allowances, automatic retirement and income-tax deductions, thanks-letter acceleration, career timeline, pension estimate, and five-year leave scenarios.

Live demo: [https://ratibi.apps.grok.bot](https://ratibi.apps.grok.bot)

## Features

- Grade and salary from **appointment date + certificate** (or manual grade entry)
- **Total pay with allowances** by ministry (certificate, position, location, hazard, engineering, university, dependents, education flat allowance, and more)
- **Thanks letters** that accelerate increment/promotion estimates (PM = 6 months seniority; minister/delegate = 1 month, capped at 3 months/year per Discipline Law art. 21)
- Automatic **retirement stoppages (10%)** and **income tax**, with net salary
- Shareable results card with next grade/rank timeline
- Future projection, pension estimate, and five-year leave scenarios

## Legal sources (reference)

- Civil servant salaries Law No. 22 of 2008 (Cabinet Resolution 400 of 2015)
- Unified Retirement Law No. 9 of 2014 (amended by Law No. 26 of 2019)
- Discipline of State Employees Law No. 14 of 1991 (art. 21 — thanks letters)
- Income Tax Law No. 113 of 1982 and direct-deduction Instructions No. 1 of 2007
- Long-term leave rules (five years at full nominal salary, renewable once at half)

Scale figures were checked against published tables and common public references. Any newer salary-scale project that is not yet enacted is not applied here.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL shown in the terminal (this project uses port `3847`).

## Important notes

- Totals include selected allowances; future projections estimate increments and promotions on the nominal scale.
- Thanks letters speed grade/rank estimates in appointment mode; they are not added to pensionable service years.
- Future promotion is an estimate and assumes eligibility and available grades.
- Pension figures are estimates and do not replace National Pension Authority decisions.

## License

MIT — see [LICENSE](LICENSE).
