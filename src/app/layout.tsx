import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Canal Dark Studio",
  description: "Tendências virais, roteiro, narração e vídeos com legenda para canal dark",
};

const NAV = [
  ["/", "Painel"],
  ["/buscador", "1 · Buscador"],
  ["/escolhidos", "2 · Escolhidos"],
  ["/desmontagem", "3 · Desmontagem"],
  ["/roteiros", "4 · Roteiros"],
  ["/montagem", "5 · Montagem"],
  ["/agenda", "6 · Aprovação e agenda"],
] as const;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="flex min-h-screen">
          <aside className="w-56 shrink-0 border-r border-line p-4">
            <Link href="/" className="mb-6 block">
              <span className="text-lg font-black">canal</span>
              <span className="text-lg font-black text-accent">dark</span>
              <span className="block text-xs text-muted">content studio</span>
            </Link>
            <nav className="flex flex-col gap-1 text-sm">
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} className="rounded-md px-2 py-1.5 text-muted hover:bg-panel hover:text-text">
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
          <main className="min-w-0 flex-1 p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
