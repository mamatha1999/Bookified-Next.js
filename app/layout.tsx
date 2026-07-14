import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { IBM_Plex_Serif, Mona_Sans } from "next/font/google";

import "./globals.css";
import Navbar from "@/components/ui/Navbar";
import { Toaster } from "sonner";

const ibmPlexSerif = IBM_Plex_Serif({
  variable: "--font-ibm-plex-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const monaSans = Mona_Sans({
  variable: "--font-mona-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bookified",
  description:
    "Transform your books into interactive AI conversations. Uploadd PDFs, and chat with your books using voice.",
  //Below is used for manually giving favicon in metadata object or else you can just add any image.png as favicon.ico in app main folder
  // icons: {
  //   icon: "/assets/image.png",
  //   shortcut: "/assets/image.png",
  //   apple: "/assets/image.png",
  // },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${ibmPlexSerif.variable} ${monaSans.variable} relative font-sans h-full antialiased`}
      >
        <body suppressHydrationWarning className="min-h-full flex flex-col">
          <Navbar />
          {children}
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
