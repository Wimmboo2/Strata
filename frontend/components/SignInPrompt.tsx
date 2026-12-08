import Link from "next/link";

export function SignInPrompt({
  heading,
  title,
  body
}: {
  heading: string;
  title: string;
  body: string;
}) {
  return (
    <div>
      <h1>{heading}</h1>
      <div className="card">
        <div className="card-title">{title}</div>
        <p className="card-body">{body}</p>
        <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="btn btn-primary" href="/register">Register</Link>
          <Link className="btn btn-secondary" href="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
