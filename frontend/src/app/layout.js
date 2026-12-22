import { Anek_Bangla } from "next/font/google";
import { Providers } from "@/components/providers";
import { SITE_URL } from "@/lib/server-api";
import "./globals.css";

const anek = Anek_Bangla({ variable: "--font-anek", subsets: ["bengali", "latin"] });

const description = "বাদামতলী থেকে পাইকারি দরে কেনা ফল কম দামে আপনার ঘরে। ক্যাশ অন ডেলিভারি।";

export const viewport = { themeColor: "#c8243d" };

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Folhat BD | Fresh fruit at low prices in Dhaka", template: "%s | Folhat BD" },
  description,
  openGraph: { siteName: "Folhat BD", locale: "en_US", type: "website", description },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${anek.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
