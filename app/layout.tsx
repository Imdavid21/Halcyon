import "@fontsource-variable/inter";
import "./globals.css";
import Link from "next/link";
import { Mark } from "../components/fx";
import { WalletProvider } from "../lib/wallet";
import { Nav } from "../components/nav";
import { Fx } from "../components/fx";

export const metadata = {
  title: "Halcyon",
  description: "Fixed rate USDC loans against tokenized stocks on Base",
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
