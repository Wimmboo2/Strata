import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found"
};

export default function NotFound() {
  return (
    <div>
      <h1>Page not found</h1>
      <p>That link does not match a page in Strata.</p>
      <p>
        <Link className="btn btn-primary" href="/">Back to the start</Link>
      </p>
    </div>
  );
}
