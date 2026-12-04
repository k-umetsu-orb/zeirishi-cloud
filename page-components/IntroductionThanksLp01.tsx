/**
 * Introduction LP Thanks page - /introduction-lp01/thanks
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { CheckCircle, ArrowRight } from "lucide-react";
import GlobalHeader from "@/components/GlobalHeader";
import GlobalFooter from "@/components/GlobalFooter";
import IntroductionContactChannels from "@/components/IntroductionContactChannels";
import {
  buildIntroductionReceptionLineUrl,
  INTRODUCTION_RECEPTION_LINE_FALLBACK_URL,
  INTRODUCTION_RECEPTION_STORAGE_KEY,
  isValidIntroductionReceptionCode,
} from "@/lib/introductionReception";

export default function IntroductionThanksLp01() {
  const router = useRouter();
  const [receptionLineUrl, setReceptionLineUrl] = useState(INTRODUCTION_RECEPTION_LINE_FALLBACK_URL);
  const [hasReceptionCode, setHasReceptionCode] = useState(false);

  useEffect(() => {
    const receptionCode = sessionStorage.getItem(INTRODUCTION_RECEPTION_STORAGE_KEY);
    if (isValidIntroductionReceptionCode(receptionCode)) {
      setReceptionLineUrl(buildIntroductionReceptionLineUrl(receptionCode!));
      setHasReceptionCode(true);
    }

    if (router.pathname !== "/introduction-lp01/thanks") return;
    if (!sessionStorage.getItem("cv_lead_pending")) return;
    sessionStorage.removeItem("cv_lead_pending");
    window.gtag?.("event", "conversion", {
      send_to: "AW-18309633981/Wyg-CMCst80cEL2v25pE",
    });
    window.fbq?.("track", "Lead");
  }, [router.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <GlobalHeader />

      <main className="flex-1 flex items-center justify-center bg-muted/20">
        <div className="container max-w-lg py-20 text-center">
          <div className="flex justify-center mb-6">
            <CheckCircle className="w-16 h-16 text-primary" />
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-4 leading-snug">
            お申し込みいただき<br />ありがとうございます！
          </h1>

          <div className="mt-8 space-y-2 text-sm text-muted-foreground leading-relaxed">
            <p>ご入力いただいた内容を確認のうえ、</p>
            <p>1〜3営業日以内に担当者よりご連絡いたします。</p>
            <p className="font-bold text-foreground">担当者よりご希望の連絡方法でご連絡いたします。</p>
            <p>自動返信メールをお送りしておりますのでご確認ください。</p>
          </div>

          <div className="mt-8 rounded-2xl border border-primary/20 bg-white p-5 shadow-sm">
            <p className="mb-3 text-sm font-bold text-foreground">お急ぎの方はこちら</p>
            <IntroductionContactChannels
              variant="thanks"
              lineContactUrl={receptionLineUrl}
              isReceptionLineUrl={hasReceptionCode}
              showPhone={false}
            />
          </div>

          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-sm text-white transition-opacity hover:opacity-90"
              style={{ background: "linear-gradient(90deg,#1a50a8,#2563eb)" }}
            >
              トップページへ戻る
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
