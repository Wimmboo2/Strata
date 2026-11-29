export function MissingConfig() {
  return (
    <div>
      <h1>Strata is not connected yet</h1>
      <div className="card">
        <div className="card-title">Database settings are missing</div>
        <p className="card-body">Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in frontend/.env.local, then start the app again.</p>
      </div>
    </div>
  );
}
