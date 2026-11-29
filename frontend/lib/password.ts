export const MIN_PASSWORD_LENGTH = 8;

export function passwordRuleError(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return "Use at least 8 characters.";
  if (password !== confirm) return "Those passwords do not match.";
  return null;
}
