export const PRAYER_METHODS = [
  { value: 17, label: "JAKIM — Malaysia" },
  { value: 20, label: "KEMENAG — Indonesia" },
  { value: 11, label: "MUIS — Singapore" },
  { value: 3, label: "Muslim World League" },
  { value: 2, label: "ISNA — North America" },
  { value: 4, label: "Umm al-Qura — Makkah" },
  { value: 5, label: "Egyptian General Authority" },
  { value: 1, label: "University of Karachi" },
  { value: 13, label: "Diyanet — Türkiye" },
  { value: 16, label: "Dubai" },
] as const;

export const ASR_SCHOOLS = [
  { value: 0, label: "Shafi'i / Maliki / Hanbali" },
  { value: 1, label: "Hanafi" },
] as const;

export const HIGH_LATITUDE_RULES = [
  { value: "", label: "Automatic (provider default)" },
  { value: "1", label: "Middle of the night" },
  { value: "2", label: "One-seventh of the night" },
  { value: "3", label: "Angle-based" },
] as const;

export function prayerMethodLabel(value: number | undefined) {
  return (
    PRAYER_METHODS.find((method) => method.value === value)?.label ??
    "Custom method"
  );
}

export function asrSchoolLabel(value: number | undefined) {
  return (
    ASR_SCHOOLS.find((school) => school.value === value)?.label ??
    "Shafi'i / Maliki / Hanbali"
  );
}

export function highLatitudeRuleLabel(value: number | null | undefined) {
  if (value == null) return "Automatic";
  return (
    HIGH_LATITUDE_RULES.find((rule) => rule.value === String(value))?.label ??
    "Automatic"
  );
}
