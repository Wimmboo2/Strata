"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div>
      <h1>Something went wrong</h1>
      <p>This page could not be loaded.</p>
      <p>
        <button className="btn btn-primary" type="button" onClick={() => reset()}>Try again</button>
      </p>
    </div>
  );
}
