import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "Prompt-to-dashboard playground",
  description: "Describe a dashboard, watch it being built widget by widget from a validated Plotly spec, and share it in the public gallery.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#070913" };

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="en" className={`${manrope.variable} ${jetbrains.variable}`}>
    <body className="font-sans">
      <Providers>{children}</Providers>
    </body>
  </html>
);

export default RootLayout;
