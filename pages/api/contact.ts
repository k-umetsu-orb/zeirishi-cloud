import type { NextApiRequest, NextApiResponse } from "next";
import { randomBytes } from "node:crypto";
import { Resend } from "resend";
import { formatContactSourceUrl, INTRODUCTION_FORM_FLOW } from "@/lib/contactSource";
import { normalizeContactableTimes, normalizePreferredContactMethod } from "@/lib/introductionContactPreferences";
import { normalizeIntroductionRequestTypes } from "@/lib/introductionRequestTypes";

const NOTIFY_TO = ["k.umezu@orb-inc.co.jp", "himori@orb-inc.co.jp", "y.suzuki@orb-inc.co.jp", "s.ohori@orb-inc.co.jp", "n.iida@orb-inc.co.jp"];

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = process.env.RESEND_FROM || "税理士クラウド <no-reply@orb-inc.co.jp>";
const RECEPTION_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function createReceptionCode(length = 8) {
  return Array.from(
    randomBytes(length),
    (byte) => RECEPTION_CODE_ALPHABET[byte % RECEPTION_CODE_ALPHABET.length],
  ).join("");
}

type ContactPayload = {
  receptionLineFollowup?: boolean;
  sourcePage?: string;
  formFlow?: string;
  clientType?: string;
  consultType?: string;
  prefectureName?: string;
  cityName?: string;
  annualSales?: string;
  legalHeirCount?: string;
  inheritanceAssets?: string[];
  inheritanceStatus?: string;
  currentTaxAdvisorContract?: string;
  advisoryContractPreference?: string;
  businessType?: string;
  companyName?: string;
  industry?: string;
  name?: string;
  email?: string;
  phone?: string;
  contactableTimes?: string[];
  preferredContactMethod?: string;
  requestTypes?: string[];
  requestDetail?: string;
};

function getConsultationCategory(clientType: string | undefined, businessType: string | undefined, isIntroductionStep: boolean) {
  if (!isIntroductionStep) return clientType || "未入力";
  if (clientType === "法人") return "法人";
  if (clientType === "個人事業主・フリーランス") return "個人";
  return `${clientType || "未入力"}（${businessType || "未入力"}）`;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function sendEmail({
  to,
  subject,
  text,
  replyTo,
}: {
  to: string | string[];
  subject: string;
  text: string;
  replyTo?: string;
}) {
  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: Array.isArray(to) ? to : [to],
    replyTo,
    subject,
    html: `<pre style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; white-space: pre-wrap; line-height: 1.7;">${escapeHtml(
      text,
    )}</pre>`,
  });

  if (error) {
    throw error;
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }

  const {
    receptionLineFollowup,
    sourcePage,
    formFlow,
    clientType,
    consultType,
    prefectureName,
    cityName,
    annualSales,
    legalHeirCount,
    inheritanceAssets,
    inheritanceStatus,
    currentTaxAdvisorContract,
    advisoryContractPreference,
    businessType,
    companyName,
    industry,
    name,
    email,
    phone,
    contactableTimes,
    preferredContactMethod,
    requestTypes,
    requestDetail,
  } = req.body as ContactPayload;

  const isIntroductionStep = formFlow === INTRODUCTION_FORM_FLOW
    || sourcePage === "/introduction/step"
    || sourcePage === "/introduction-lp01/step";
  const isInheritanceTax = clientType === "相続税申告";
  const isCorporate = businessType === "法人";
  const isIndividual = businessType === "個人";
  const isCorporationPlanned = businessType === "法人設立予定";
  const requiresContractQuestions = isCorporate || isIndividual || isCorporationPlanned;
  const requiresIndustry = isCorporate || isIndividual || isCorporationPlanned;
  const consultationCategory = getConsultationCategory(clientType, businessType, isIntroductionStep);
  const financialAmountLabel = clientType === "相続税申告" ? "おおよその相続財産の総額" : "年間のおおよその売上額";
  const inheritanceAssetText = inheritanceAssets?.join("、") || "未入力";
  const contactableTimeText = normalizeContactableTimes(contactableTimes).join("、") || "未選択";
  const preferredContactMethodText = normalizePreferredContactMethod(preferredContactMethod);
  const normalizedRequestTypes = normalizeIntroductionRequestTypes(requestTypes);
  const requestTypesText = normalizedRequestTypes.join("、");
  const sourcePageUrl = formatContactSourceUrl(sourcePage);

  if (
    !prefectureName ||
    !name?.trim() ||
    !email?.trim() ||
    !phone?.trim() ||
    (!isIntroductionStep && !requestDetail?.trim()) ||
    (isIntroductionStep && (!annualSales?.trim() || !businessType?.trim())) ||
    (isIntroductionStep && !isInheritanceTax && normalizedRequestTypes.length === 0) ||
    (isIntroductionStep && isInheritanceTax && (!legalHeirCount?.trim() || !inheritanceAssets?.length || !inheritanceStatus?.trim())) ||
    (isIntroductionStep && requiresContractQuestions && (!advisoryContractPreference?.trim() || !currentTaxAdvisorContract?.trim())) ||
    (isIntroductionStep && isCorporate && !companyName?.trim()) ||
    (isIntroductionStep && requiresIndustry && !industry?.trim())
  ) {
    res.status(400).json({ ok: false, error: "必須項目が未入力です" });
    return;
  }

  const area = cityName ? `${prefectureName} ${cityName}` : prefectureName;
  const receptionCode = receptionLineFollowup ? createReceptionCode() : undefined;

  try {
    // 1通目: 社内通知
    await sendEmail({
      to: NOTIFY_TO,
      replyTo: email,
      subject: `【税理士クラウド お問い合わせ】${consultType ? `${consultType} - ` : ""}${name}`,
      text: [
        ...(receptionCode ? [`【受付番号】${receptionCode}`] : []),
        `【流入元ページ】${sourcePageUrl}`,
        `【ご相談者様の区分】${consultationCategory}`,
        ...(isIntroductionStep && isCorporate ? [`【会社名】${companyName}`] : []),
        ...(isIntroductionStep && requiresIndustry ? [`【業種】${industry}`] : []),
        `【お名前】${name}`,
        `【メールアドレス】${email}`,
        `【電話番号】${phone || "未入力"}`,
        `【日中つながりやすい時間帯】${contactableTimeText}`,
        `【ご希望の連絡方法】${preferredContactMethodText}`,
        ...(isIntroductionStep && requiresContractQuestions ? [`【税理士との顧問契約を希望する】${advisoryContractPreference}`, `【現在の税理士契約の有無】${currentTaxAdvisorContract}`] : []),
        `【お探しのエリア】${area}`,
        ...(isIntroductionStep && isInheritanceTax ? [`【法定相続人】${legalHeirCount}`, `【相続財産】${inheritanceAssetText}`] : []),
        ...(isIntroductionStep ? [`【${financialAmountLabel}】${annualSales}`] : []),
        ...(isIntroductionStep && isInheritanceTax ? [`【相続の発生状況】${inheritanceStatus}`] : []),
        ...(isIntroductionStep
          ? isInheritanceTax
            ? [`【依頼したい内容】${requestDetail?.trim() || "未入力"}`]
            : [`【依頼内容】${requestTypesText}`, `【補足】${requestDetail?.trim() || "未入力"}`]
          : [`【依頼したい内容】${requestDetail}`]),
      ].join("\n"),
    });

    // 2通目: お客様への自動返信
    await sendEmail({
      to: email,
      subject: "【自動返信】お問い合わせありがとうございます（税理士クラウド）",
      text: [
        `${name} 様`,
        "",
        "このたびは税理士クラウドにお問い合わせいただきありがとうございます。",
        "以下の内容で受け付けいたしました。",
        "",
        `【ご相談者様の区分】${consultationCategory}`,
        ...(isIntroductionStep && isCorporate ? [`【会社名】${companyName}`] : []),
        ...(isIntroductionStep && requiresIndustry ? [`【業種】${industry}`] : []),
        `【お名前】${name}`,
        `【メールアドレス】${email}`,
        `【電話番号】${phone || "未入力"}`,
        `【日中つながりやすい時間帯】${contactableTimeText}`,
        `【ご希望の連絡方法】${preferredContactMethodText}`,
        ...(isIntroductionStep && requiresContractQuestions ? [`【税理士との顧問契約を希望する】${advisoryContractPreference}`, `【現在の税理士契約の有無】${currentTaxAdvisorContract}`] : []),
        `【お探しのエリア】${area}`,
        ...(isIntroductionStep && isInheritanceTax ? [`【法定相続人】${legalHeirCount}`, `【相続財産】${inheritanceAssetText}`] : []),
        ...(isIntroductionStep ? [`【${financialAmountLabel}】${annualSales}`] : []),
        ...(isIntroductionStep && isInheritanceTax ? [`【相続の発生状況】${inheritanceStatus}`] : []),
        ...(isIntroductionStep
          ? isInheritanceTax
            ? [`【依頼したい内容】${requestDetail?.trim() || "未入力"}`]
            : [`【依頼内容】${requestTypesText}`, `【補足】${requestDetail?.trim() || "未入力"}`]
          : [`【依頼したい内容】${requestDetail}`]),
        "",
        "内容を確認のうえ、担当のコーディネーターより1〜3営業日以内にご連絡いたします。",
        "今しばらくお待ちください。",
        "",
        "※本メールは自動送信です。",
        "",
        "□■━━━━━━━━━━━━━━━━━━━━━━━",
        "税理士クラウド（運営: orb株式会社）",
        "https://zeirishi-cloud.jp/",
        "□■━━━━━━━━━━━━━━━━━━━━━━━",
      ].join("\n"),
    });

    res.status(200).json({ ok: true, ...(receptionCode ? { receptionCode } : {}) });
  } catch (err) {
    console.error("contact mail error:", err);
    res.status(500).json({ ok: false, error: "メール送信に失敗しました" });
  }
}
