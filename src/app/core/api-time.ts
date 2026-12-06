// The API sends times in UTC but without a zone ("2026-11-27T12:53:57").
// JavaScript would read such a string as local time, which is an hour off
// in Macedonia, so we add the missing "Z" to say it is UTC.
export function parseApiTime(value: string): Date {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}
