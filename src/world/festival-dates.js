// When Rome's festivals fall, worked out from the date alone (offline, no calendar to download). Pure functions
// with no imports, so the tests can load them: world/festivals.js decides what to do with the answer.
//
//  carnevale   from Giovedì grasso to Martedì grasso (52 to 47 days before Easter Sunday)
//  nataleRoma  19-23 April, around the 21st, Rome's birthday (founded 753 BC)
//  ferragosto  10-20 August
export const FESTIVAL_IDS = ["carnevale", "nataleRoma", "ferragosto"];

/** Easter Sunday of a Gregorian year, as [month (1-12), day] (the "anonymous Gregorian" computus). */
export function easterSunday(year) {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31),
    day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
}

// a calendar day as a number that orders correctly (no time zones involved: local dates only)
const dayNo = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000);

/** The first and last day of Carnevale in a year (Giovedì grasso, Martedì grasso), as day numbers. */
export function carnevaleDays(year) {
  const [m, d] = easterSunday(year),
    easter = dayNo(year, m, d);
  return [easter - 52, easter - 47];
}

/** The same two days as "YYYY-MM-DD" strings (for the tests and the debug menu). */
export function carnevaleDates(year) {
  return carnevaleDays(year).map((n) => new Date(n * 86400000).toISOString().slice(0, 10));
}

/** The festival on a local date (a Date), or null. */
export function festivalOn(date) {
  const y = date.getFullYear(),
    m = date.getMonth() + 1,
    d = date.getDate(),
    n = dayNo(y, m, d);
  const [c0, c1] = carnevaleDays(y);
  if (n >= c0 && n <= c1) return "carnevale";
  if (m === 4 && d >= 19 && d <= 23) return "nataleRoma";
  if (m === 8 && d >= 10 && d <= 20) return "ferragosto";
  return null;
}

/** Which occurrence a festival on this date is ("carnevale-2027"): a choice made for it lasts until it ends. */
export const occurrence = (id, date) => id + "-" + date.getFullYear();

/** How old Rome turns on its birthday in a year (21 April 753 BC: 2027 is the 2780th). */
export const romeAge = (year) => year + 753;
