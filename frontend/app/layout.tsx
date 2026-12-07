import "./globals.css";

export const metadata = {
  title: "FinCore",
  description: "Simulated digital wallet dashboard"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
