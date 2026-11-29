import { DashboardPreview } from "../components/DashboardPreview";

export default function Home() {
  return (
    <div>
      <h1>
        <span style={{ display: "block" }}>Keep every project</span>
        <span style={{ display: "block" }}>on one warm shelf.</span>
      </h1>
      <p>Strata tracks status, labels, and live activity from public GitHub repos in one calm place.</p>
      <p>
        <a className="btn btn-primary" href="/register">Start tracking</a>{" "}
        <a className="btn btn-secondary" href="#dashboard">See the dashboard</a>
      </p>
      <section id="dashboard" aria-labelledby="dashboard-heading" style={{ marginTop: 35 }}>
        <h2 id="dashboard-heading">The dashboard</h2>
        <p>After you register, your repos show up here. You set each one to building, finished, or paused. There is no public project list.</p>
        <DashboardPreview />
      </section>
      <div style={{ marginTop: 35, display: "grid", gap: 18 }}>
        <div className="feature-row" style={{ background: "var(--panel-1)", borderRadius: 28, padding: 26 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}><span className="dot" /><h2 style={{ fontSize: 25, margin: 0 }}>Statuses that stay honest</h2></div>
          <p style={{ margin: 0 }}>Every project is building, finished, or paused. Three states, no clutter, easy to scan.</p>
        </div>
        <div className="feature-row" style={{ background: "var(--panel-2)", borderRadius: 28, padding: 26 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}><span className="dot" /><h2 style={{ fontSize: 25, margin: 0 }}>Labels for your own map</h2></div>
          <p style={{ margin: 0 }}>Tag projects frontend, side-project, or ai. Labels stay scoped to your projects.</p>
        </div>
        <div className="feature-row" style={{ background: "var(--panel-3)", borderRadius: 28, padding: 26 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}><span className="dot" /><h2 style={{ fontSize: 25, margin: 0 }}>Activity from public repos</h2></div>
          <p style={{ margin: 0 }}>Commits, pull requests, and issues are copied into Strata so pages load fast and history stays put.</p>
        </div>
      </div>
      <section id="how" aria-labelledby="how-heading" style={{ marginTop: 35 }}>
        <h2 id="how-heading">How it works</h2>
        <ol className="steps">
          <li>Register with your email and a GitHub profile link.</li>
          <li>Choose the public repos to track. Forks and archived repos stay out unless you include them.</li>
          <li>Set a status and labels, then sync commits, pull requests, and issues.</li>
        </ol>
      </section>
      <div className="tint-patch" style={{ marginTop: 35 }}>
        <h2>Start with one project</h2>
        <p>Register with email and your GitHub profile link, then link a public repo.</p>
        <p><a className="btn btn-primary" href="/register">Start tracking</a></p>
      </div>
    </div>
  );
}
