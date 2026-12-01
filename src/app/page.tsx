import { CalculatorShell } from "@/components/calculator-shell";

export default function Home() {
  return (
    <main className="relative flex-1 overflow-x-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[70vh]"
      >
        <div className="hero-orb absolute -left-16 top-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(31,111,139,0.28),transparent_70%)]" />
        <div className="hero-orb absolute right-0 top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(15,92,69,0.22),transparent_70%)] [animation-delay:1.2s]" />
        <svg
          className="hero-wave absolute bottom-0 left-0 w-[140%] text-[color:var(--leaf)] opacity-20"
          viewBox="0 0 1440 180"
          fill="currentColor"
        >
          <path d="M0,96L80,106.7C160,117,320,139,480,133.3C640,128,800,96,960,90.7C1120,85,1280,107,1360,117.3L1440,128L1440,180L0,180Z" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <header className="reveal-up mb-10 max-w-3xl">
          <p className="mb-3 font-[family-name:var(--font-amiri)] text-4xl font-bold text-[color:var(--leaf)] sm:text-5xl">
            راتبي
          </p>
          <h1 className="text-balance text-3xl font-extrabold leading-tight text-[color:var(--ink)] sm:text-4xl">
            حاسبة راتب الموظف العراقي
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-[color:var(--ink-soft)] sm:text-lg">
            أدخل تاريخ تعيينك أو درجتك، واختر وزارتك والمخصصات، لتعرف راتبك الكلي
            الآن وبعد سنوات، وراتبك التقاعدي، وأثر إجازة الخمس سنوات — بخطوات
            بسيطة وبالعربية.
          </p>
        </header>

        <CalculatorShell />
      </div>
    </main>
  );
}
