import "./globals.css";
export const metadata = { title: "Halcyon", description: "Fixed fee weekend loans against tokenized stocks on Base" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="wrap">{children}</div>
      </body>
    </html>
  );
}
