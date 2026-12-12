import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import Navbar from "@/components/layout/navbar";
import { RoleProvider } from "@/components/providers/role-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { cn } from "@/lib/utils";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const shipporiMincho = localFont({
  src: [
    {
      path: "./fonts/shippori-mincho-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/shippori-mincho-700.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/shippori-mincho-800.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "entryplug · Event Ticketing & Door Access",
  description:
    "Discover live events, book instant QR passes, manage ticket tiers, and validate entry cleanly at the door.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        ibmPlexSans.variable,
        shipporiMincho.variable,
        ibmPlexMono.variable,
      )}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          <RoleProvider>
            <ToastProvider>
              <Navbar />
              <div className="flex-1 flex flex-col">{children}</div>
              <Footer />
              <MobileTabBar />
            </ToastProvider>
          </RoleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
