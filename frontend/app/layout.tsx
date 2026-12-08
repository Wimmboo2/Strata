import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Caprasimo, Figtree } from "next/font/google";
import { AuthStatus } from "../components/AuthStatus";
import { PrimaryNav } from "../components/PrimaryNav";
import { ThemeToggle } from "../components/ThemeToggle";
import { getServerProfile, getServerUser } from "../lib/supabase-server";
import { siteUrl } from "../lib/site";

const caprasimo = Caprasimo({ weight: "400", subsets: ["latin"], variable: "--font-caprasimo", display: "swap" });
const figtree = Figtree({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-figtree", display: "swap" });

const description = "Track personal projects with status, labels, and live activity from public GitHub repos.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Strata",
    template: "%s · Strata"
  },
  description,
  openGraph: {
    description,
    siteName: "Strata",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    description
  }
};

const themeInit = `(function(){try{var t=localStorage.getItem("strata-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  const authed = !!user;
  let accountLabel: string | null = null;
  if (user) {
    try {
      const profile = await getServerProfile(user.id);
      const name = profile?.display_name?.trim();
      accountLabel = name || user.email || "Account";
    } catch {
      accountLabel = user.email || "Account";
    }
  }

  return (
    <html lang="en" className={caprasimo.variable + " " + figtree.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <header className="site-header">
          <PrimaryNav authed={authed}>
            <ThemeToggle />
            {accountLabel ? <AuthStatus initialLabel={accountLabel} /> : null}
          </PrimaryNav>
        </header>
        <main className="page">{children}</main>
        <footer className="site-footer">
          <p className="card-meta" style={{ marginTop: 0 }}>Strata keeps projects on the account that created them.</p>
          <p style={{ display: "flex", gap: 16, flexWrap: "wrap", margin: "8px 0 0" }}>
            <Link href="/">Home</Link>
            <Link href="/#how">How it works</Link>
            <Link href="/privacy">Privacy</Link>
            {authed ? <Link href="/projects">Dashboard</Link> : <Link href="/login">Login</Link>}
          </p>
        </footer>
      </body>
    </html>
  );
}
