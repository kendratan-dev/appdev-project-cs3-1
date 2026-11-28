import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/NavBar";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "Kalinga Queue — Clinic Appointment & Queue System",
  description: "Patient intake, live consultation queue, and visit records.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="font-sans bg-[#FFF7FA] text-[#2B1422] antialiased selection:bg-[#FFD6E7] selection:text-[#2B1422]">
        <NavBar />
        {children}
      </body>
    </html>
  );
}