import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import { ORIGIN, SHARE } from "@/lib/site";
import "./globals.css";

const text = Sofia_Sans({ subsets: ["cyrillic", "latin"], variable: "--font-text", display: "swap" });
const condensed = Sofia_Sans_Extra_Condensed({ subsets: ["cyrillic", "latin"], variable: "--font-condensed", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(ORIGIN || "http://localhost:3000"),
  alternates: { canonical: "/" },
  openGraph: { ...SHARE, url: "/" },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  title: "Изделия от стомана по поръчка и заваръчни услуги в София | FRAMA",
  description: "Рамки за легла, крака за маси и столове, огради, навеси, конструкции и стълбища по Вашите размери. Заваръчни услуги в София. Обадете се: 0877 754 211.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b0d0f" };

/** Решава преди първото рисуване дали посетителят получава 3D сценария или статичния вариант. */
const mode = `(function(){var d=document.documentElement,ok=!matchMedia('(prefers-reduced-motion: reduce)').matches;if(!ok){try{ok=localStorage.getItem('frama3d')==='on'}catch(e){}if(!ok)d.dataset.calm=''}if(ok){try{var c=document.createElement('canvas'),g=c.getContext('webgl2');ok=!!g;g&&g.getExtension('WEBGL_lose_context')&&g.getExtension('WEBGL_lose_context').loseContext()}catch(e){ok=false}}d.dataset.motion=ok?'full':'static';d.dataset.tone='dark'})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bg" className={`${text.variable} ${condensed.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: mode }} /></head>
      <body>{children}</body>
    </html>
  );
}
