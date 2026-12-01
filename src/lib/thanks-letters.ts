/**
 * كتب الشكر والتقدير — أثرها على العلاوة والترفيع (القدم)
 *
 * - كتاب شكر من رئيس مجلس الوزراء: قدم 6 أشهر لأغراض العلاوة والترفيع
 *   (إعمامات الأمانة العامة / المالية؛ كتابان = سنة؛ الثالث يُرحَّل للسنة التالية)
 * - كتاب شكر من الرئاسة أو مجلس الوزراء أو الوزير أو من يخوله:
 *   قدم شهر واحد عن كل شكر، وبما لا يزيد على 3 أشهر في السنة الواحدة
 *   (المادة 21 أولاً من قانون انضباط موظفي الدولة رقم 14 لسنة 1991)
 */

export interface ThanksInput {
  /** كتب شكر من رئيس مجلس الوزراء */
  pmLetters: number;
  /** كتب شكر من الوزير / من يخوله / جهات المادة 21 */
  ministerLetters: number;
  /** سنوات الخدمة التقريبية لسقف كتب الوزير (3 أشهر/سنة) */
  serviceYears: number;
}

export interface ThanksResult {
  pmMonths: number;
  ministerMonths: number;
  totalMonths: number;
  /** سنوات كاملة تُضاف لتسريع العلاوة/الترفيع */
  fullYearsAccelerated: number;
  notes: string[];
}

export function calculateThanksAcceleration(
  input: ThanksInput,
): ThanksResult {
  const notes: string[] = [];
  const pm = Math.max(0, Math.floor(input.pmLetters));
  const ministerRaw = Math.max(0, Math.floor(input.ministerLetters));

  // كل كتاب من رئيس الوزراء = 6 أشهر
  const pmMonths = pm * 6;
  if (pm > 0) {
    notes.push(
      `كتب رئيس الوزراء: ${pm} × 6 أشهر = ${pmMonths} شهراً قدماً (كتابان = سنة علاوة/ترفيع).`,
    );
  }
  if (pm >= 3) {
    notes.push(
      "إذا صدر أكثر من كتابين من رئيس الوزراء في السنة نفسها، يُرحَّل الثالث إلى السنة التالية وفق ضوابط الأمانة العامة.",
    );
  }

  // سقف 3 أشهر لكل سنة خدمة لكتب الوزير
  const ministerCap = Math.max(3, Math.floor(input.serviceYears) * 3);
  const ministerMonths = Math.min(ministerRaw, ministerCap);
  if (ministerRaw > 0) {
    notes.push(
      `كتب الوزير/من يخوله: ${ministerMonths} شهراً قدماً (شهر لكل كتاب، سقف 3 أشهر/سنة — المادة 21 من قانون الانضباط).`,
    );
  }
  if (ministerRaw > ministerMonths) {
    notes.push(
      `أُسقط ${ministerRaw - ministerMonths} كتاباً من احتساب الوزير بسبب سقف الـ3 أشهر سنوياً.`,
    );
  }

  const totalMonths = pmMonths + ministerMonths;
  const fullYearsAccelerated = Math.floor(totalMonths / 12);

  if (totalMonths === 0) {
    notes.push(
      "لم تُدخل كتب شكر بعد. كتاب رئيس الوزراء يسرّع العلاوة/الترفيع بستة أشهر لكل كتاب.",
    );
  } else {
    notes.push(
      `إجمالي القدم من كتب الشكر: ${totalMonths} شهراً ≈ ${fullYearsAccelerated} سنة كاملة لتسريع المسار الوظيفي.`,
    );
  }

  return {
    pmMonths,
    ministerMonths,
    totalMonths,
    fullYearsAccelerated,
    notes,
  };
}
