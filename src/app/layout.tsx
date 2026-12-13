import type { Metadata } from "next";
import {
  Instrument_Sans,
  Source_Code_Pro,
  Wix_Madefor_Display,
} from "next/font/google";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const wixMadefor = Wix_Madefor_Display({
  variable: "--font-wix",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "DevVault — Agency Technical Vault & Client Hub",
  description:
    "Centralized technical documentation, encrypted .env & infrastructure vault, legal/invoices, and Kanban board for software agencies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${sourceCodePro.variable} ${wixMadefor.variable} dark h-full antialiased`}
    >
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-surface text-on-surface font-body antialiased">
        {children}
      </body>
    </html>
  );
}
