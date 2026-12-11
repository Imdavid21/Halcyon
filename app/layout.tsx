import "./globals.css";
import { WalletProvider } from "../lib/wallet";
import { Nav } from "../components/nav";

export const metadata = {
  title: "Halcyon",
  description: "Fixed fee weekend loans against tokenized stocks on Base",
};

export const viewport = { themeColor: "#101013", width: "device-width", initialScale: 1, maximumScale: 5, viewportFit: "cover" as const };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <div className="wrap">
            <Nav />
            {children}
            <footer>
              <span>Halcyon runs on Morpho Midnight on Base. Not available in the United States.</span>
              <span>Unaudited. Built for Base Stocks Maxxing.</span>
            </footer>
          </div>
        </WalletProvider>
      </body>
    </html>
  );
}
