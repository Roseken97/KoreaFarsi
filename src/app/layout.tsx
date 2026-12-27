import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display, Vazirmatn } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { DeploymentVersionCheck } from "@/components/DeploymentVersionCheck";
import { InstallPrompt } from "@/components/shell/InstallPrompt";
import { EARLY_INSTALL_SCRIPT } from "@/lib/install-client";
import { UiSounds } from "@/components/shell/UiSounds";
import { PresencePing } from "@/components/shell/PresencePing";
import { I18nProvider } from "@/lib/i18n/client";
import { dirOf } from "@/lib/i18n/config";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { requestInstallPromptMode } from "@/lib/shell";
import { hostShell } from "@/lib/host";
import { headers } from "next/headers";
import { BRAND, IS_INDEXABLE_DEPLOYMENT, SITE_URL, siteNameOf } from "@/lib/seo";
import { getCopyOverrides } from "@/lib/site-copy/queries";
import "./globals.css";

// PROVISIONAL typography (UX_SPECS: serif display for branding, sans body).
// Confirm exact families against KoreaFarsi-UX-Sketches.pdf.
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const vazirmatn = Vazirmatn({ variable: "--font-vazirmatn", subsets: ["arabic", "latin"], preload: false });

/** Public token from Search Console's "HTML tag" method for https://koreafarsi.ir (not a secret). */
const GOOGLE_SITE_VERIFICATION = "TljK_Q64lSzFt_3J2RDmIICVzO7LR-LFHthUlcjDfJA";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  const isSiteHost = hostShell((await headers()).get("host")) === "site";
  const description = m.homepage.metaDescription;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: siteNameOf(locale), template: `%s | ${siteNameOf(locale)}` },
    description,
    applicationName: siteNameOf(locale),
    keywords:
      locale === "fa"
        ? ["آموزش زبان کره‌ای", "یادگیری زبان کره‌ای", "کتاب آموزش کره‌ای", "الفبای کره‌ای", "هانگول", "دوره زبان کره‌ای", "کوریافارسی", "کوریا فارسی", "آموزش کره‌ای کوریافارسی", "KoreaFarsi"]
        : ["learn Korean", "Korean for Persian speakers", "Korean course", "Hangul", "Korean books", "KoreaFarsi"],
    openGraph: {
      type: "website",
      siteName: siteNameOf(locale),
      title: m.homepage.metaTitle,
      description,
      locale: locale === "fa" ? "fa_IR" : "en_US",
      alternateLocale: locale === "fa" ? "en_US" : "fa_IR",
    },
    twitter: { card: "summary_large_image", title: m.homepage.metaTitle, description },
    // The logo next to the site link in Google results comes from these home-page <link rel="icon"> tags.
    // Keep the URLs stable: Google re-fetches them rarely. /favicon.ico is also the classic fallback path.
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
        { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: "/icons/apple-touch-icon.png",
    },
    // iOS: open full-screen from the home screen, no Safari address bar.
    // Only the app opens full-screen from the iOS home screen; a website on the home screen stays a Safari tab.
    appleWebApp: { capable: !isSiteHost, title: BRAND.name, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    // Previews/staging: keep the duplicate copy out of Google. Pages that set their own `robots` are already noindex.
    ...(IS_INDEXABLE_DEPLOYMENT ? {} : { robots: { index: false, follow: false } }),
    // Google Search Console ownership check (the token from "HTML tag" verification); env overrides the built-in one.
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || GOOGLE_SITE_VERIFICATION },
    // eNAMAD domain-ownership check: <meta name="enamad" content="…" />.
    other: { enamad: "53884137" },
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const overrides = await getCopyOverrides(locale);
  const installMode = await requestInstallPromptMode();
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${playfair.variable} ${inter.variable} ${vazirmatn.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {/* Holds the browser's install offer: on the app host a button opens it on the first tap; on the website it is never
            shown, so nobody installs the website's address by accident. */}
        <script dangerouslySetInnerHTML={{ __html: EARLY_INSTALL_SCRIPT }} />
        <I18nProvider locale={locale} overrides={overrides}>
          {children}
          <InstallPrompt mode={installMode} />
        </I18nProvider>
        <ServiceWorkerRegister />
        <DeploymentVersionCheck initialVersion={process.env.VERCEL_GIT_COMMIT_SHA || ""} />
        <UiSounds />
        <PresencePing />
      </body>
    </html>
  );
}
