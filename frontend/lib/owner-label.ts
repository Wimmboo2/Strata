export function ownerLabel(
  profile: { display_name: string | null; github_username: string | null } | null | undefined,
  isMine: boolean
): string {
  if (isMine) return "Yours";
  const name = profile?.display_name?.trim();
  if (name) return name;
  const login = profile?.github_username?.trim();
  if (login) return login;
  return "Another member";
}
