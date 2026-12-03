export const INTRODUCTION_REQUEST_TYPE_OPTIONS = [
  "記帳（帳簿づけ）",
  "毎月の相談（顧問）",
  "決算・申告（確定申告）",
  "設立・開業の手続き",
  "まだわからない（担当者に相談したい）",
] as const;

const INTRODUCTION_REQUEST_TYPE_SET = new Set<string>(INTRODUCTION_REQUEST_TYPE_OPTIONS);

export function normalizeIntroductionRequestTypes(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value.filter(
    (item): item is string => typeof item === "string" && INTRODUCTION_REQUEST_TYPE_SET.has(item),
  );
}
