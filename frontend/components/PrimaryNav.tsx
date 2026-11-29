"use client";

import type { ReactNode } from "react";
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
      <a className="nav-brand" href={authed ? "/projects" : "/"}>Strata</a>
      {authed ? (
        <>
          <a href="/projects" aria-current={current("/projects") ? "page" : undefined}>Dashboard</a>
          <a href="/settings" aria-current={current("/settings") ? "page" : undefined}>Settings</a>
        </>
      ) : authPage ? (
        <a href={path === "/login" ? "/register" : "/login"}>{path === "/login" ? "Register" : "Login"}</a>
      ) : (
        <>
          <a href="/#dashboard">See the dashboard</a>
          <a href="/login" aria-current={current("/login") ? "page" : undefined}>Login</a>
          <a href="/register" className="btn btn-primary">Start tracking</a>
        </>
      )}
      {children}
    </nav>
  );
}
