import { Geist, JetBrains_Mono, Oxanium } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { FornitoreQuery } from "@/components/fornitore-query";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const oxanium = Oxanium({ subsets: ["latin"], variable: "--font-heading" });

export const metadata = {
  title: "DejaBug",
  description: "Il diario dei bug: ritrova causa e soluzione degli errori che hai già risolto.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="it"
      suppressHydrationWarning
      className={`${geist.variable} ${jetbrainsMono.variable} ${oxanium.variable} antialiased`}
    >
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <FornitoreQuery>{children}</FornitoreQuery>
        </ThemeProvider>
      </body>
    </html>
  );
}
