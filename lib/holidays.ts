/**
 * Indonesian National Holidays (Hari Libur Nasional) in YYYY-MM-DD format.
 * Used to calculate working days in a month (excluding Sundays and national holidays).
 */
export const INDONESIA_HOLIDAYS: ReadonlySet<string> = new Set([
  // 2025
  "2025-01-01", // Tahun Baru Masehi
  "2025-01-27", // Isra Mikraj
  "2025-01-29", // Tahun Baru Imlek
  "2025-03-29", // Hari Suci Nyepi
  "2025-03-31", // Idul Fitri
  "2025-04-01", // Idul Fitri
  "2025-04-18", // Wafat Yesus Kristus
  "2025-04-20", // Kebangkitan Yesus Kristus
  "2025-05-01", // Hari Buruh
  "2025-05-12", // Hari Raya Waisak
  "2025-05-29", // Kenaikan Yesus Kristus
  "2025-06-01", // Hari Lahir Pancasila
  "2025-06-06", // Idul Adha
  "2025-06-27", // Tahun Baru Islam
  "2025-08-17", // Hari Kemerdekaan RI
  "2025-09-05", // Maulid Nabi
  "2025-12-25", // Hari Raya Natal

  // 2026
  "2026-01-01", // Tahun Baru Masehi
  "2026-01-16", // Isra Mikraj
  "2026-02-17", // Tahun Baru Imlek
  "2026-03-19", // Hari Suci Nyepi
  "2026-03-21", // Idul Fitri
  "2026-03-22", // Idul Fitri
  "2026-04-03", // Wafat Yesus Kristus
  "2026-04-05", // Kebangkitan Yesus Kristus
  "2026-05-01", // Hari Buruh
  "2026-05-14", // Kenaikan Yesus Kristus
  "2026-05-27", // Idul Adha
  "2026-05-31", // Hari Raya Waisak
  "2026-06-01", // Hari Lahir Pancasila
  "2026-06-16", // Tahun Baru Islam
  "2026-08-17", // Hari Kemerdekaan RI
  "2026-08-25", // Maulid Nabi
  "2026-12-25", // Hari Raya Natal

  // 2027
  "2027-01-01", // Tahun Baru Masehi
  "2027-01-05", // Isra Mikraj
  "2027-02-06", // Tahun Baru Imlek
  "2027-03-09", // Hari Suci Nyepi
  "2027-03-10", // Idul Fitri
  "2027-03-11", // Idul Fitri
  "2027-03-26", // Wafat Yesus Kristus
  "2027-03-28", // Kebangkitan Yesus Kristus
  "2027-05-01", // Hari Buruh
  "2027-05-06", // Kenaikan Yesus Kristus
  "2027-05-17", // Idul Adha
  "2027-05-20", // Hari Raya Waisak
  "2027-06-01", // Hari Lahir Pancasila
  "2027-06-06", // Tahun Baru Islam
  "2027-08-15", // Maulid Nabi
  "2027-08-17", // Hari Kemerdekaan RI
  "2027-12-25", // Hari Raya Natal
]);

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isWorkingDay(
  year: number,
  month: number,
  day: number,
  extraSet: Set<string>
): boolean {
  const date = new Date(year, month - 1, day);
  if (date.getDay() === 0) return false; // Exclude Sunday
  const iso = toIsoDate(year, month, day);
  if (INDONESIA_HOLIDAYS.has(iso) || extraSet.has(iso)) return false;
  return true;
}

/**
 * Count total working days in a month (excluding Sundays and national/extra holidays).
 */
export function countWorkingDaysInMonth(
  year: number,
  month: number,
  extraHolidays: string[] = []
): number {
  const extraSet = new Set(extraHolidays.map((s) => s.trim()).filter(Boolean));
  const lastDay = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = 1; d <= lastDay; d++) {
    if (isWorkingDay(year, month, d, extraSet)) count++;
  }
  return Math.max(1, count);
}

/**
 * Count remaining working days from `day` through the end of the month (inclusive),
 * excluding Sundays and national/extra holidays.
 */
export function countRemainingWorkingDays(
  year: number,
  month: number,
  day: number,
  extraHolidays: string[] = []
): number {
  const extraSet = new Set(extraHolidays.map((s) => s.trim()).filter(Boolean));
  const lastDay = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = day; d <= lastDay; d++) {
    if (isWorkingDay(year, month, d, extraSet)) count++;
  }
  return Math.max(1, count);
}
