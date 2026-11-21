export interface HolidayItem {
  date: string;
  title: string;
  kind: "feriado" | "facultativo";
}

function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getBrazilHolidays(year: number): HolidayItem[] {
  const easter = easterSunday(year);
  const carnivalMonday = addDays(easter, -48);
  const carnivalTuesday = addDays(easter, -47);
  const goodFriday = addDays(easter, -2);
  const corpusChristi = addDays(easter, 60);

  return [
    { date: `${year}-01-01`, title: "Confraternização Universal", kind: "feriado" },
    { date: toDateKey(carnivalMonday), title: "Carnaval", kind: "facultativo" },
    { date: toDateKey(carnivalTuesday), title: "Carnaval", kind: "facultativo" },
    { date: toDateKey(goodFriday), title: "Paixão de Cristo", kind: "feriado" },
    { date: `${year}-04-21`, title: "Tiradentes", kind: "feriado" },
    { date: `${year}-05-01`, title: "Dia do Trabalhador", kind: "feriado" },
    { date: toDateKey(corpusChristi), title: "Corpus Christi", kind: "facultativo" },
    { date: `${year}-09-07`, title: "Independência do Brasil", kind: "feriado" },
    { date: `${year}-10-12`, title: "Nossa Senhora Aparecida", kind: "feriado" },
    { date: `${year}-11-02`, title: "Finados", kind: "feriado" },
    { date: `${year}-11-15`, title: "Proclamação da República", kind: "feriado" },
    { date: `${year}-12-25`, title: "Natal", kind: "feriado" },
  ];
}