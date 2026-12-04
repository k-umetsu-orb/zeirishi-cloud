export const INTRODUCTION_RECEPTION_STORAGE_KEY = "zeirishi-cloud-reception-code";
export const INTRODUCTION_RECEPTION_LINE_FALLBACK_URL = "https://line.me/R/ti/p/@205tukhm";

const LINE_OFFICIAL_ACCOUNT_ID = "@205tukhm";
const RECEPTION_CODE_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

export function isValidIntroductionReceptionCode(value: string | null | undefined) {
  return Boolean(value && RECEPTION_CODE_PATTERN.test(value));
}

export function buildIntroductionReceptionLineUrl(receptionCode: string) {
  const encodedLineId = encodeURIComponent(LINE_OFFICIAL_ACCOUNT_ID);
  const encodedMessage = encodeURIComponent(`受付番号：${receptionCode}`);
  return `https://line.me/R/oaMessage/${encodedLineId}/?${encodedMessage}`;
}
