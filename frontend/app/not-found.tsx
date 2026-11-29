import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found"
};

export default function NotFound() {
  return (
    <div>
      <h1>Page not found</h1>
      <p>That link does not match a page in Strata.</p>
      <p>
        <a className="btn btn-primary" href="/">Back to the start</a>
      </p>
    </div>
  );
}
