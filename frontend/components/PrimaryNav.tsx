"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function PrimaryNav({ authed, children }: { authed: boolean; children: ReactNode }) {
  const path = usePathname() || "/";
  const authPage = path === "/login" || path === "/register";

  function current(href: string) {
    if (href === "/projects") return path === "/projects" || path.startsWith("/projects/");
    return path === href || path.startsWith(href + "/");
  }

  return (
    <nav className="nav" aria-label="Primary">
      <Link className="nav-brand" href={authed ? "/projects" : "/"}>Strata</Link>
      {authed ? (
        <>
          <Link href="/projects" aria-current={current("/projects") ? "page" : undefined}>Dashboard</Link>
          <Link href="/settings" aria-current={current("/settings") ? "page" : undefined}>Settings</Link>
        </>
      ) : authPage ? (
        <Link href={path === "/login" ? "/register" : "/login"}>{path === "/login" ? "Register" : "Login"}</Link>
      ) : (
        <>
          <Link href="/#dashboard">See the dashboard</Link>
          <Link href="/login" aria-current={current("/login") ? "page" : undefined}>Login</Link>
          <Link href="/register" className="btn btn-primary">Start tracking</Link>
        </>
      )}
      {children}
    </nav>
  );
}
