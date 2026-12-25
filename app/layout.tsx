import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "PipoSwoosh — Game Edukasi Motion IoT",
  description:
    "Belajar sambil bergerak! Game edukasi interaktif berbasis gelang sensor gerak ESP32 + MPU6050 untuk anak SD.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${fredoka.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white font-sans text-[#333333] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
