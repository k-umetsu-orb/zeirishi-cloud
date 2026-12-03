import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import { ArrowRight, Building2, CheckCircle2, FilePenLine, Landmark, LockKeyhole, MessageCircle, UserRound } from "lucide-react";
import GlobalFooter from "@/components/GlobalFooter";
import { INTRODUCTION_FORM_FLOW, normalizeIntroductionSourcePath } from "@/lib/contactSource";
import { getAllPrefectures, getCitiesByPrefecture } from "@/lib/data";
import { CONTACTABLE_TIME_OPTIONS, PREFERRED_CONTACT_METHOD_OPTIONS } from "@/lib/introductionContactPreferences";
import { INTRODUCTION_REQUEST_TYPE_OPTIONS } from "@/lib/introductionRequestTypes";
import {
  INTRODUCTION_RECEPTION_STORAGE_KEY,
  isValidIntroductionReceptionCode,
} from "@/lib/introductionReception";
import logoIcon from "@/images/税アイコン.png";
import logoText from "@/images/ロゴテキスト.png";
import coordinatorImage from "@/images/女性1_crop.png";

const STARTERS = [
  { label: "法人", icon: Building2 },
  { label: "法人設立・法人化予定", icon: FilePenLine },
  { label: "個人事業主・フリーランス", icon: UserRound },
  { label: "相続税申告", icon: Landmark },
];

const REGION_GROUPS = [
  { label: "関東", prefectures: ["ibaraki", "tochigi", "gunma", "saitama", "chiba", "tokyo", "kanagawa"] },
  { label: "北海道・東北", prefectures: ["hokkaido", "aomori", "iwate", "miyagi", "akita", "yamagata", "fukushima"] },
  { label: "北陸・甲信越", prefectures: ["niigata", "toyama", "ishikawa", "fukui", "yamanashi", "nagano"] },
  { label: "東海", prefectures: ["gifu", "shizuoka", "aichi", "mie"] },
  { label: "近畿", prefectures: ["shiga", "kyoto", "osaka", "hyogo", "nara", "wakayama"] },
  { label: "中国・四国", prefectures: ["tottori", "shimane", "okayama", "hiroshima", "yamaguchi", "tokushima", "kagawa", "ehime", "kochi"] },
  { label: "九州・沖縄", prefectures: ["fukuoka", "saga", "nagasaki", "kumamoto", "oita", "miyazaki", "kagoshima", "okinawa"] },
  { label: "国外", prefectures: [] },
];

const ANNUAL_SALES_OPTIONS = [
  "年500万円未満",
  "年500万円〜1,000万円未満",
  "年1,000万円〜2,000万円未満",
  "年2,000万円以上",
];

const CORPORATE_ANNUAL_SALES_OPTIONS = [
  "年1,000万円未満",
  "年1,000万円〜3,000万円未満",
  "年3,000万円〜5,000万円未満",
  "年5,000万円〜1億円未満",
  "年1億円以上",
];

const INHERITANCE_ASSET_TOTAL_OPTIONS = [
  "3,600万円未満",
  "3,600万円〜5,000万円未満",
  "5,000万円〜8,000万円未満",
  "8,000万円〜1億円未満",
  "1億円〜2億円未満",
  "2億円以上",
  "わからない",
];

const LEGAL_HEIR_OPTIONS = ["1人", "2人", "3人", "4人", "5人以上", "わからない"];
const INHERITANCE_ASSET_OPTIONS = ["預金・株式など金融資産", "土地・建物", "自動車", "生命保険", "不明な財産がある"];
const INHERITANCE_STATUS_OPTIONS = ["発生（お亡くなりになっている）", "未発生（お亡くなりになっていない）", "わからない"];

function getDefaultBusinessType(clientType: string) {
  if (clientType === "法人") return "法人";
  if (clientType === "法人設立・法人化予定") return "法人設立予定";
  if (clientType === "個人事業主・フリーランス") return "個人";
  return "";
}

type ChoiceCardProps = {
  label: string;
  selected: boolean;
  onClick: () => void;
  icon?: typeof Building2;
  disabled?: boolean;
};

function ChoiceCard({ label, selected, onClick, icon: Icon, disabled = false }: ChoiceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`intro-questionnaire__choice ${selected ? "is-selected" : ""}`}
      aria-pressed={selected}
    >
      {Icon && <Icon />}
      <span>{label}</span>
      {selected && <CheckCircle2 aria-hidden="true" />}
    </button>
  );
}

function MultipleChoiceCard({ label, selected, onClick }: Omit<ChoiceCardProps, "icon" | "disabled">) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`intro-questionnaire__choice intro-questionnaire__choice--multiple ${selected ? "is-selected" : ""}`}
      aria-pressed={selected}
    >
      <span className="intro-questionnaire__choice-checkbox" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

function CoordinatorAvatar({ decorative = false }: { decorative?: boolean }) {
  return (
    <div className="intro-questionnaire__assistant-icon" aria-hidden={decorative || undefined}>
      <Image src={coordinatorImage} alt={decorative ? "" : "税理士クラウドのコーディネーター"} fill sizes="40px" />
    </div>
  );
}

function QuestionMessage({ children, showAvatar = true }: { children: ReactNode; showAvatar?: boolean }) {
  return (
    <div className={`intro-questionnaire__question-prompt ${showAvatar ? "" : "intro-questionnaire__question-prompt--without-avatar"}`}>
      {showAvatar && <CoordinatorAvatar decorative />}
      <div className="intro-questionnaire__question-message">{children}</div>
    </div>
  );
}

export default function IntroductionQuestionnaireLp01() {
  const router = useRouter();
  const allPrefectures = useMemo(() => getAllPrefectures(), []);
  const [step, setStep] = useState(0);
  const [clientType, setClientType] = useState("");
  const [region, setRegion] = useState("");
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");
  const [annualSales, setAnnualSales] = useState("");
  const [legalHeirCount, setLegalHeirCount] = useState("");
  const [inheritanceAssets, setInheritanceAssets] = useState<string[]>([]);
  const [inheritanceStatus, setInheritanceStatus] = useState("");
  const [currentTaxAdvisorContract, setCurrentTaxAdvisorContract] = useState("");
  const [advisoryContractPreference, setAdvisoryContractPreference] = useState("");
  const [requestTypes, setRequestTypes] = useState<string[]>([]);
  const [requestDetail, setRequestDetail] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [contactableTimes, setContactableTimes] = useState<string[]>([]);
  const [preferredContactMethod, setPreferredContactMethod] = useState("電話");
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const initial = router.query.clientType;
    if (typeof initial === "string" && STARTERS.some(({ label }) => label === initial)) {
      setClientType(initial);
      setBusinessType(getDefaultBusinessType(initial));
      setStep(1);
    }
  }, [router.query.clientType]);

  useEffect(() => {
    if (step === 0) return;

    const timer = window.setTimeout(() => {
      document.querySelector<HTMLElement>(`[data-question-step="${step}"]`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);

    return () => window.clearTimeout(timer);
  }, [step]);

  const cities = useMemo(() => (prefecture ? getCitiesByPrefecture(prefecture) : []), [prefecture]);
  const selectedPrefecture = allPrefectures.find((item) => item.slug === prefecture);
  const sourcePage = normalizeIntroductionSourcePath(router.query.sourcePage, "/introduction-lp01");
  const visiblePrefectures = useMemo(
    () => allPrefectures.filter((item) => !region || REGION_GROUPS.find(({ label }) => label === region)?.prefectures.includes(item.slug)),
    [allPrefectures, region],
  );
  const isCorporate = businessType === "法人";
  const isIndividual = businessType === "個人";
  const isCorporationPlanned = businessType === "法人設立予定";
  const requiresContractQuestions = isCorporate || isIndividual || isCorporationPlanned;
  const requiresIndustry = isCorporate || isIndividual || isCorporationPlanned;
  const isBusinessTypeFixed = clientType === "法人" || clientType === "法人設立・法人化予定" || clientType === "個人事業主・フリーランス";
  const isInheritanceTax = clientType === "相続税申告";
  const legalHeirsStep = 4;
  const inheritanceAssetsStep = 5;
  const financialAmountStep = isInheritanceTax ? 6 : 4;
  const inheritanceStatusStep = 7;
  const requestDetailStep = isInheritanceTax ? 8 : 5;
  const contactStep = isInheritanceTax ? 9 : 6;
  const progressStep = step === 0 ? 0 : step <= 3 ? 1 : step < requestDetailStep ? 2 : step === requestDetailStep ? 3 : 4;
  const financialAmountQuestion = isInheritanceTax ? "おおよその相続財産の総額を教えてください" : "年間のおおよその売上額を教えてください";
  const requestDetailPlaceholder = isInheritanceTax
    ? "例\n・相続税申告の手続き\n・相続財産の評価（不動産など）\n・二次相続を見据えた対策"
    : "例\n・法人化とその後の顧問契約\n・初年度決算申告（IT関連業）\n・新規法人設立";
  const annualSalesOptions = isInheritanceTax
    ? INHERITANCE_ASSET_TOTAL_OPTIONS
    : clientType === "法人" || clientType === "法人設立・法人化予定"
    ? CORPORATE_ANNUAL_SALES_OPTIONS
    : ANNUAL_SALES_OPTIONS;
  const hasRequestDetail = Boolean(requestDetail.trim());
  const hasRequiredProfile = Boolean(
    businessType
    && (!isCorporate || companyName.trim())
    && (!requiresIndustry || industry.trim())
    && (!requiresContractQuestions || (advisoryContractPreference && currentTaxAdvisorContract)),
  );

  function selectClientType(type: string) {
    setClientType(type);
    setBusinessType(getDefaultBusinessType(type));
    setAnnualSales("");
    setLegalHeirCount("");
    setInheritanceAssets([]);
    setInheritanceStatus("");
    setStep(1);
  }

  function next() {
    if (!canContinue) return;
    if (step < contactStep) {
      setStep((current) => current + 1);
      return;
    }
    void submit();
  }

  async function submit() {
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receptionLineFollowup: true,
          sourcePage,
          formFlow: INTRODUCTION_FORM_FLOW,
          clientType,
          consultType: clientType,
          prefectureName: selectedPrefecture?.name || (prefecture === "overseas" ? "海外" : "未選択"),
          cityName: cities.find((item) => item.slug === city)?.name || "",
          annualSales,
          legalHeirCount,
          inheritanceAssets,
          inheritanceStatus,
          currentTaxAdvisorContract,
          advisoryContractPreference,
          businessType,
          companyName: companyName.trim(),
          industry: industry.trim(),
          name,
          email,
          phone,
          contactableTimes,
          preferredContactMethod,
          requestTypes,
          requestDetail: requestDetail.trim(),
        }),
      });

      if (!response.ok) throw new Error("送信に失敗しました");
      const result = await response.json() as { receptionCode?: string };
      if (isValidIntroductionReceptionCode(result.receptionCode)) {
        sessionStorage.setItem(INTRODUCTION_RECEPTION_STORAGE_KEY, result.receptionCode!);
      } else {
        sessionStorage.removeItem(INTRODUCTION_RECEPTION_STORAGE_KEY);
      }
      window.oaiq?.("measure", "lead_created", { type: "customer_action" });
      sessionStorage.setItem("cv_lead_pending", "1");
      await router.push("/introduction-lp01/thanks");
    } catch {
      setSubmitError("送信に失敗しました。時間をおいてもう一度お試しください。");
    } finally {
      setIsSubmitting(false);
    }
  }

  const canContinue = step === 0
    ? Boolean(clientType)
    : step === 1
    ? Boolean(region)
    : step === 2
    ? Boolean(prefecture)
    : step === 3
    ? true
    : isInheritanceTax && step === legalHeirsStep
    ? Boolean(legalHeirCount)
    : isInheritanceTax && step === inheritanceAssetsStep
    ? inheritanceAssets.length > 0
    : step === financialAmountStep
    ? Boolean(annualSales)
    : isInheritanceTax && step === inheritanceStatusStep
    ? Boolean(inheritanceStatus)
    : step === requestDetailStep
    ? isInheritanceTax || requestTypes.length > 0
    : step === contactStep
    ? Boolean(hasRequiredProfile && name.trim() && email.trim() && phone.trim() && agreed)
    : false;

  return (
    <div className="min-h-screen bg-[#e5f4fd] text-[#153e79]">
      <main className="intro-questionnaire">
        <div className="intro-questionnaire__progress-wrap">
          <Link href="/introduction-lp01" className="intro-questionnaire__brand" aria-label="税理士クラウド紹介サービスへ戻る">
            <Image src={logoIcon} alt="" width={32} height={32} priority />
            <Image src={logoText} alt="税理士クラウド" width={144} height={24} priority />
          </Link>
          <div className="intro-questionnaire__progress" aria-label={`ステップ ${progressStep + 1} / 5`}>
            <span>STEP</span>
            {Array.from({ length: 5 }, (_, index) => (
              <i key={index} className={index <= progressStep ? "is-active" : ""}>{index + 1}</i>
            ))}
            <strong>入力は30秒で完了</strong>
          </div>
        </div>

        <div className="intro-questionnaire__content">
          <div className="intro-questionnaire__assistant">
            <CoordinatorAvatar />
            <p>税理士クラウドのコーディネーターです。<b>あなたに合った税理士をご紹介します！</b></p>
          </div>

          {step >= 0 && <section className="intro-questionnaire__question" data-question-step="0">
            <QuestionMessage showAvatar={false}>まずはご相談者様について教えてください</QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--stack intro-questionnaire__options--starters">
                {STARTERS.map(({ label, icon }) => <ChoiceCard key={label} label={label} icon={icon} selected={clientType === label} onClick={() => selectClientType(label)} />)}
              </div>
            </div>
          </section>}

          {step >= 1 && <section className="intro-questionnaire__question" data-question-step="1">
            <QuestionMessage>お探しの地域を教えてください</QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--two">
                {REGION_GROUPS.map(({ label }) => <ChoiceCard key={label} label={label} selected={region === label} onClick={() => { setRegion(label); setPrefecture(""); setCity(""); setStep(2); }} />)}
              </div>
            </div>
          </section>}

          {step >= 2 && <section className="intro-questionnaire__question" data-question-step="2">
            <QuestionMessage>都道府県を教えてください</QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--two">
                {region === "国外" ? <ChoiceCard label="海外" selected={prefecture === "overseas"} onClick={() => { setPrefecture("overseas"); setCity(""); setStep(3); }} /> : visiblePrefectures.map((item) => <ChoiceCard key={item.slug} label={item.name} selected={prefecture === item.slug} onClick={() => { setPrefecture(item.slug); setCity(""); setStep(3); }} />)}
              </div>
            </div>
          </section>}

          {step >= 3 && <section className="intro-questionnaire__question" data-question-step="3">
            <QuestionMessage>市区町村を教えてください <small>任意</small></QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__select-wrap">
                <label htmlFor="city">市区町村（任意）</label>
                <select id="city" value={city} onChange={(event) => setCity(event.target.value)} disabled={!prefecture}>
                  <option value="">選択してください</option>
                  {cities.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
              </div>
              {step === 3 && <div className="intro-questionnaire__actions"><button type="button" onClick={() => setStep(4)} className="intro-questionnaire__back">スキップ</button><button type="button" onClick={next} className="intro-questionnaire__next">次へ<ArrowRight /></button></div>}
            </div>
          </section>}

          {isInheritanceTax && step >= legalHeirsStep && <section className="intro-questionnaire__question" data-question-step={legalHeirsStep}>
            <QuestionMessage>法定相続人は何人いますか <small>1つだけ選択</small></QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--two">
                {LEGAL_HEIR_OPTIONS.map((label) => <ChoiceCard key={label} label={label} selected={legalHeirCount === label} onClick={() => { setLegalHeirCount(label); setStep(inheritanceAssetsStep); }} />)}
              </div>
            </div>
          </section>}

          {isInheritanceTax && step >= inheritanceAssetsStep && <section className="intro-questionnaire__question" data-question-step={inheritanceAssetsStep}>
            <QuestionMessage>該当する相続財産をお選びください <small>複数選択可</small></QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--stack">
                {INHERITANCE_ASSET_OPTIONS.map((label) => <MultipleChoiceCard key={label} label={label} selected={inheritanceAssets.includes(label)} onClick={() => setInheritanceAssets((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label])} />)}
              </div>
              {step === inheritanceAssetsStep && <div className="intro-questionnaire__actions"><span /><button type="button" disabled={!canContinue} onClick={next} className="intro-questionnaire__next">次へ<ArrowRight /></button></div>}
            </div>
          </section>}

          {step >= financialAmountStep && <section className="intro-questionnaire__question" data-question-step={financialAmountStep}>
            <QuestionMessage>{financialAmountQuestion}</QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--stack">
                {annualSalesOptions.map((label) => <ChoiceCard key={label} label={label} selected={annualSales === label} onClick={() => { setAnnualSales(label); setStep(isInheritanceTax ? inheritanceStatusStep : requestDetailStep); }} />)}
              </div>
            </div>
          </section>}

          {isInheritanceTax && step >= inheritanceStatusStep && <section className="intro-questionnaire__question" data-question-step={inheritanceStatusStep}>
            <QuestionMessage>相続が発生しているか、現状を教えて下さい</QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__options intro-questionnaire__options--stack">
                {INHERITANCE_STATUS_OPTIONS.map((label) => <ChoiceCard key={label} label={label} selected={inheritanceStatus === label} onClick={() => { setInheritanceStatus(label); setStep(requestDetailStep); }} />)}
              </div>
            </div>
          </section>}

          {step >= requestDetailStep && <section className="intro-questionnaire__question" data-question-step={requestDetailStep}>
            <QuestionMessage>{isInheritanceTax ? <>税理士に依頼したい内容を教えてください <small>任意</small></> : <>税理士に依頼内容を選択してください <small>必須 / 複数選択可</small></>}</QuestionMessage>
            <div className="intro-questionnaire__card">
              {!isInheritanceTax && <div className="intro-questionnaire__options intro-questionnaire__options--stack">
                {INTRODUCTION_REQUEST_TYPE_OPTIONS.map((label) => <MultipleChoiceCard key={label} label={label} selected={requestTypes.includes(label)} onClick={() => setRequestTypes((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label])} />)}
              </div>}
              <div className={`intro-questionnaire__textarea-wrap ${isInheritanceTax ? "" : "intro-questionnaire__request-supplement"}`}>
                <label htmlFor="requestDetail">{isInheritanceTax ? "依頼したい内容（任意）" : "補足（任意）"}</label>
                <textarea id="requestDetail" value={requestDetail} onChange={(event) => setRequestDetail(event.target.value)} rows={6} placeholder={requestDetailPlaceholder} />
              </div>
              {step === requestDetailStep && (isInheritanceTax
                ? <div className="intro-questionnaire__actions"><button type="button" onClick={() => setStep(contactStep)} className={`intro-questionnaire__back ${hasRequestDetail ? "" : "is-primary"}`}>スキップ</button><button type="button" disabled={!hasRequestDetail} onClick={next} className={`intro-questionnaire__next ${hasRequestDetail ? "" : "is-muted"}`}>次へ<ArrowRight /></button></div>
                : <div className="intro-questionnaire__actions"><span /><button type="button" disabled={!canContinue} onClick={next} className="intro-questionnaire__next">次へ<ArrowRight /></button></div>)}
            </div>
          </section>}

          {step >= contactStep && <section className="intro-questionnaire__question" data-question-step={contactStep}>
            <QuestionMessage>最後に、税理士情報を受け取るための連絡先情報を教えてください</QuestionMessage>
            <div className="intro-questionnaire__card">
              <div className="intro-questionnaire__contact-fields">
                <div className="intro-questionnaire__privacy-note"><LockKeyhole /> 入力情報は個人情報保護方針に基づき、許可なく第三者に共有されることはありません。</div>
                <label>法人/個人<select value={businessType} onChange={(event) => setBusinessType(event.target.value)} disabled={isBusinessTypeFixed} required><option value="">選択してください</option><option value="法人">法人</option><option value="個人">個人</option><option value="法人設立予定">法人設立予定</option></select></label>
                {isCorporate && <label>会社名<input value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="例：株式会社税理士クラウド" required /></label>}
                {requiresIndustry && <label>業種<input value={industry} onChange={(event) => setIndustry(event.target.value)} placeholder="例：IT・Webサービス" required /></label>}
                <label>お名前<input value={name} onChange={(event) => setName(event.target.value)} placeholder="例：山田 太郎" required /></label>
                <label>メールアドレス<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="例：zeiri4@zeiri4.com" required /></label>
                <label>電話番号<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="例：0312345678" required /></label>
                <fieldset className="intro-questionnaire__optional-group">
                  <legend>日中つながりやすい時間帯 <small>任意 / 複数選択可</small></legend>
                  <div className="intro-questionnaire__compact-options">
                    {CONTACTABLE_TIME_OPTIONS.map((option) => {
                      const selected = contactableTimes.includes(option);
                      return <label key={option} className={`intro-questionnaire__compact-choice ${selected ? "is-selected" : ""}`}><input type="checkbox" checked={selected} onChange={() => setContactableTimes((current) => current.includes(option) ? current.filter((item) => item !== option) : [...current, option])} /><span>{option}</span></label>;
                    })}
                  </div>
                </fieldset>
                <fieldset className="intro-questionnaire__optional-group">
                  <legend>ご希望の連絡方法</legend>
                  <div className="intro-questionnaire__compact-options intro-questionnaire__compact-options--three">
                    {PREFERRED_CONTACT_METHOD_OPTIONS.map((option) => <label key={option} className={`intro-questionnaire__compact-choice ${preferredContactMethod === option ? "is-selected" : ""}`}><input type="radio" name="preferredContactMethod" value={option} checked={preferredContactMethod === option} onChange={(event) => setPreferredContactMethod(event.target.value)} /><span>{option}</span></label>)}
                  </div>
                </fieldset>
                {requiresContractQuestions && <label>税理士との顧問契約を希望する<select value={advisoryContractPreference} onChange={(event) => setAdvisoryContractPreference(event.target.value)} required><option value="">選択してください</option><option value="はい">はい</option><option value="いいえ">いいえ</option><option value="未定">未定</option></select></label>}
                {requiresContractQuestions && <label>現在の税理士契約の有無<select value={currentTaxAdvisorContract} onChange={(event) => setCurrentTaxAdvisorContract(event.target.value)} required><option value="">選択してください</option><option value="契約している">契約している</option><option value="契約していない">契約していない</option></select></label>}
                <label className="intro-questionnaire__agreement"><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} /><span><a href="https://orb-inc.co.jp/privacy-policy" target="_blank" rel="noreferrer">プライバシーポリシー</a>に同意する</span></label>
              </div>
              {submitError && <p className="intro-questionnaire__error">{submitError}</p>}
              <div className="intro-questionnaire__actions"><span /><button type="button" disabled={!canContinue || isSubmitting} onClick={next} className="intro-questionnaire__next">{isSubmitting ? "送信中..." : "税理士の紹介を依頼する"}<ArrowRight /></button></div>
            </div>
          </section>}

          <div className="intro-questionnaire__support"><MessageCircle /> 途中で迷った場合も、担当者がご希望を丁寧にお伺いします。</div>
        </div>
      </main>
      <GlobalFooter />
      <style jsx global>{`
        .intro-questionnaire { min-height: calc(100vh - 80px); background: linear-gradient(180deg, #d9effb 0%, #edf8fe 100%); padding-bottom: 72px; }
        .intro-questionnaire__progress-wrap { background: #fff; box-shadow: 0 1px 0 rgba(31, 89, 151, .12); }
        .intro-questionnaire__brand { display: flex; width: fit-content; align-items: center; gap: 8px; margin: 0 auto; padding: 10px 20px 8px; text-decoration: none; }
        .intro-questionnaire__brand img:first-child { width: 32px; height: 32px; object-fit: contain; }
        .intro-questionnaire__brand img:last-child { width: 144px; height: 24px; object-fit: contain; }
        .intro-questionnaire__progress { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 36px; padding: 8px 16px; background: #07519a; color: #fff; font-size: .66rem; font-weight: 800; }
        .intro-questionnaire__progress i { display: grid; width: 17px; height: 17px; place-items: center; border: 1px solid #b7dcf7; border-radius: 999px; color: #cde7fb; font-size: .56rem; font-style: normal; }
        .intro-questionnaire__progress i.is-active { border-color: #fff; background: #fff; color: #07519a; }
        .intro-questionnaire__progress strong { margin-left: 10px; color: #cfeafb; font-size: .59rem; }
        .intro-questionnaire__content { width: min(100% - 32px, 640px); margin: 0 auto; padding-top: 42px; }
        .intro-questionnaire__assistant { display: flex; align-items: center; gap: 10px; margin: 0 0 16px; }
        .intro-questionnaire__assistant-icon { position: relative; width: 40px; height: 40px; flex: 0 0 40px; overflow: hidden; border: 2px solid #0d70bf; border-radius: 50%; background: #fff; }
        .intro-questionnaire__assistant-icon img { object-fit: cover; object-position: 55% top; transform: translateX(2px) scale(1.08); transform-origin: 55% top; }
        .intro-questionnaire__assistant p { margin: 0; padding: 10px 14px; border-radius: 9px; background: #fff; color: #385675; font-size: .78rem; line-height: 1.5; }
        .intro-questionnaire__assistant b { color: #0757ac; }
        .intro-questionnaire__question { margin-top: 34px; scroll-margin-top: 18px; }
        .intro-questionnaire__question:first-of-type { margin-top: 0; }
        .intro-questionnaire__question-prompt { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; }
        .intro-questionnaire__question-prompt--without-avatar { margin-left: 50px; }
        .intro-questionnaire__question-prompt--without-avatar .intro-questionnaire__question-message { max-width: 100%; }
        .intro-questionnaire__question-message { width: fit-content; max-width: calc(100% - 50px); border-radius: 2px 11px 11px 11px; background: #fff; padding: 10px 14px; box-shadow: 0 4px 12px rgba(43, 91, 139, .1); color: #385675; font-size: .8rem; font-weight: 800; line-height: 1.55; }
        .intro-questionnaire__question-message small { display: inline-block; margin-left: 4px; color: #5f7c9b; font-size: .68rem; }
        .intro-questionnaire__card { border-radius: 9px; background: #fff; padding: 30px; box-shadow: 0 10px 24px rgba(43, 91, 139, .12); }
        .intro-questionnaire__heading { margin-bottom: 24px; text-align: center; }
        .intro-questionnaire__heading > span { color: #0b76c6; font-size: .68rem; font-weight: 900; letter-spacing: .12em; }
        .intro-questionnaire__heading h1 { margin: 5px 0 8px; color: #17467e; font-size: 1.22rem; font-weight: 900; line-height: 1.5; }
        .intro-questionnaire__heading p { margin: 0; color: #607996; font-size: .72rem; line-height: 1.65; }
        .intro-questionnaire__options { display: grid; gap: 10px; }
        .intro-questionnaire__options--two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .intro-questionnaire__options--starters .intro-questionnaire__choice { min-height: 58px; }
        .intro-questionnaire__choice { display: flex; min-height: 45px; align-items: center; justify-content: center; gap: 9px; border: 1.5px solid #70a5da; border-radius: 4px; background: #fff; padding: 9px 14px; color: #16579d; font-size: .83rem; font-weight: 800; text-align: center; transition: .18s ease; }
        .intro-questionnaire__choice:not(:disabled):hover, .intro-questionnaire__choice.is-selected { border-color: #0a70c1; background: #e9f4fd; box-shadow: inset 0 0 0 1px #0a70c1; }
        .intro-questionnaire__choice:disabled { cursor: default; opacity: 1; }
        .intro-questionnaire__choice > svg { width: 19px; height: 19px; flex: 0 0 auto; }
        .intro-questionnaire__choice > svg:last-child { color: #0a70c1; }
        .intro-questionnaire__choice--multiple { display: grid; grid-template-columns: 20px 1fr 20px; justify-items: center; }
        .intro-questionnaire__choice--multiple > span:last-child { grid-column: 2; }
        .intro-questionnaire__choice-checkbox { grid-column: 1; width: 18px; height: 18px; border: 1.5px solid #6b8eb2; border-radius: 3px; background: #fff; }
        .intro-questionnaire__choice--multiple.is-selected .intro-questionnaire__choice-checkbox { display: grid; place-items: center; border-color: #0a70c1; background: #0a70c1; color: #fff; }
        .intro-questionnaire__choice--multiple.is-selected .intro-questionnaire__choice-checkbox::after { content: "✓"; font-size: .78rem; line-height: 1; }
        .intro-questionnaire__select-wrap, .intro-questionnaire__textarea-wrap { display: grid; gap: 8px; }
        .intro-questionnaire__select-wrap label, .intro-questionnaire__textarea-wrap label, .intro-questionnaire__contact-fields > label { color: #1b5698; font-size: .76rem; font-weight: 800; }
        .intro-questionnaire__select-wrap select, .intro-questionnaire__textarea-wrap textarea, .intro-questionnaire__contact-fields input:not([type=checkbox]):not([type=radio]), .intro-questionnaire__contact-fields select { width: 100%; border: 1px solid #82b2e2; border-radius: 4px; background: #fff; padding: 12px; color: #153e79; font: inherit; font-size: .86rem; outline: none; }
        .intro-questionnaire__select-wrap select:focus, .intro-questionnaire__textarea-wrap textarea:focus, .intro-questionnaire__contact-fields input:focus, .intro-questionnaire__contact-fields select:focus { border-color: #0875c9; box-shadow: 0 0 0 3px rgba(8, 117, 201, .13); }
        .intro-questionnaire__textarea-wrap textarea { resize: vertical; line-height: 1.65; }
        .intro-questionnaire__request-supplement { margin-top: 18px; }
        .intro-questionnaire__contact-fields { display: grid; gap: 14px; }
        .intro-questionnaire__contact-fields > label { display: grid; gap: 6px; }
        .intro-questionnaire__optional-group { display: grid; gap: 8px; min-width: 0; margin: 0; padding: 0; border: 0; }
        .intro-questionnaire__optional-group legend { margin: 0; padding: 0; color: #1b5698; font-size: .76rem; font-weight: 800; }
        .intro-questionnaire__optional-group legend small { margin-left: 4px; color: #6b819a; font-size: .66rem; font-weight: 700; }
        .intro-questionnaire__compact-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .intro-questionnaire__compact-options--three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .intro-questionnaire__compact-choice { display: flex; min-width: 0; min-height: 42px; align-items: center; gap: 8px; border: 1px solid #82b2e2; border-radius: 4px; padding: 9px 10px; color: #315f91; font-size: .76rem; font-weight: 700; line-height: 1.35; cursor: pointer; }
        .intro-questionnaire__compact-choice.is-selected { border-color: #0875c9; background: #e9f4fd; box-shadow: inset 0 0 0 1px #0875c9; color: #16579d; }
        .intro-questionnaire__compact-choice input { width: 15px; height: 15px; flex: 0 0 auto; margin: 0; accent-color: #0875c9; }
        .intro-questionnaire__privacy-note { display: flex; align-items: flex-start; gap: 7px; border-radius: 5px; background: #eaf4fc; padding: 10px; color: #39618c; font-size: .7rem; font-weight: 700; line-height: 1.55; }
        .intro-questionnaire__privacy-note svg { width: 15px; height: 15px; flex: 0 0 auto; }
        .intro-questionnaire__agreement { display: flex !important; align-items: center; gap: 8px; }
        .intro-questionnaire__agreement input { width: 16px; height: 16px; accent-color: #0875c9; }
        .intro-questionnaire__agreement a { color: #0765b6; text-decoration: underline; }
        .intro-questionnaire__actions { display: flex; justify-content: space-between; gap: 10px; margin-top: 24px; }
        .intro-questionnaire__back, .intro-questionnaire__next { display: inline-flex; min-height: 43px; align-items: center; justify-content: center; gap: 7px; border-radius: 4px; padding: 0 24px; font-size: .82rem; font-weight: 900; }
        .intro-questionnaire__back { border: 0; background: #93c9eb; color: #fff; }
        .intro-questionnaire__back.is-primary { background: #079ddd; }
        .intro-questionnaire__next { min-width: 55%; border: 0; background: #079ddd; color: #fff; }
        .intro-questionnaire__next:disabled { opacity: .52; cursor: not-allowed; }
        .intro-questionnaire__next.is-muted { background: #93c9eb; opacity: 1; }
        .intro-questionnaire__back svg, .intro-questionnaire__next svg { width: 17px; height: 17px; }
        .intro-questionnaire__error { margin: 16px 0 0; color: #c52d2d; font-size: .78rem; font-weight: 700; text-align: center; }
        .intro-questionnaire__support { display: flex; align-items: center; justify-content: center; gap: 7px; margin: 20px auto 0; color: #477191; font-size: .72rem; font-weight: 700; text-align: center; }
        .intro-questionnaire__support svg { width: 18px; height: 18px; }
        @media (max-width: 640px) { .intro-questionnaire__content { width: min(100% - 24px, 640px); padding-top: 28px; } .intro-questionnaire__question { margin-top: 28px; } .intro-questionnaire__question-prompt { gap: 8px; } .intro-questionnaire__question-prompt--without-avatar { margin-left: 48px; } .intro-questionnaire__question-message { max-width: calc(100% - 38px); font-size: .76rem; } .intro-questionnaire__card { padding: 24px 18px; } .intro-questionnaire__progress { gap: 5px; padding-inline: 8px; } .intro-questionnaire__progress strong { display: none; } .intro-questionnaire__assistant p { font-size: .7rem; } .intro-questionnaire__options--two { grid-template-columns: 1fr; } .intro-questionnaire__choice { min-height: 48px; font-size: .84rem; } .intro-questionnaire__compact-choice { padding-inline: 8px; font-size: .7rem; } .intro-questionnaire__actions { flex-direction: column-reverse; } .intro-questionnaire__back, .intro-questionnaire__next { width: 100%; } }
      `}</style>
    </div>
  );
}
