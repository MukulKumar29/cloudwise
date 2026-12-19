import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "CloudWise: service-model and cost advisor",
  description: "Recommends a cloud service model and compares monthly costs on the ABES Cloud rate card",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <strong>CloudWise</strong>
          <Link href="/">Advisor</Link>
          <Link href="/how-we-decide">How we decide</Link>
                    <Link href="/scenarios">Saved</Link>
          <Link href="/compare">Compare</Link>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}