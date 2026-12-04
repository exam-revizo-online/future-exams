/** Results Day displays are seasonal, using the UK calendar month. */
export function isResultsDaySeason(date: Date): boolean {
  const month = Number(new Intl.DateTimeFormat("en-GB", {
    month: "numeric",
    timeZone: "Europe/London",
  }).format(date));
  return month >= 6 && month <= 9;
}