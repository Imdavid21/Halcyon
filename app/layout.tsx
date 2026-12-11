import "./globals.css";
import { WalletProvider } from "../lib/wallet";
import { Nav } from "../components/nav";

export const metadata = {
  title: "Halcyon",
  description: "Fixed rate USDC loans against tokenized stocks on Base",
};

export const viewport = { themeColor: "#f5f5f8", width: "device-width", initialScale: 1, maximumScale: 5, viewportFit: "cover" as const };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <WalletProvider>
          <div className="wrap">
            <Nav />
            {children}
            <footer>
              <span>Halcyon is an interface to Morpho fixed rate markets on Base. Not available in the United States.</span>
              <span>Unaudited. Built for Base Stocks Maxxing.</span>
            </footer>
          </div>
        </WalletProvider>
      </body>
    </html>
  );
}
