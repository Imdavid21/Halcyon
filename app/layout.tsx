import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import Link from "next/link";
import { Mark } from "../components/fx";
import { Banner } from "../components/ascii";
import { WalletProvider } from "../lib/wallet";
import { Nav } from "../components/nav";
import { Fx } from "../components/fx";

const SITE = "https://v0-arbitrage-bot-architecture.vercel.app";
export const metadata = {
  metadataBase: new URL(SITE),
  title: "Halcyon",
  description: "Fixed rate USDC loans against tokenized stocks on Base",
  openGraph: { title: "Halcyon: fixed rates on your stocks", description: "Borrow USDC against stock tokens on Base at a rate locked before you sign.", images: ["/og.png"], type: "website" },
  twitter: { card: "summary_large_image", title: "Halcyon: fixed rates on your stocks", description: "Borrow USDC against stock tokens on Base at a rate locked before you sign.", images: ["/og.png"] },
};

export const viewport = { themeColor: "#000000", width: "device-width", initialScale: 1, maximumScale: 5, viewportFit: "cover" as const };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <div className="wrap">
            <Fx />
            <Nav />
            {children}
            <Banner className="foot-banner" />
            <footer>
              <span className="brand"><Mark size={20} />Halcyon</span>
              <span className="flinks"><Link href="/">Markets</Link><Link href="/positions">Portfolio</Link><Link href="/about">Guide</Link><Link href="/risk">Risk</Link></span>
              <span>Unaudited. Not available in the United States.</span>
            </footer>
          </div>
        </WalletProvider>
      </body>
    </html>
  );
}
