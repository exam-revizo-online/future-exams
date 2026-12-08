/** Signup offers paid plans without blocking the student's original destination. */
export function signupPlanTarget(target: string): string {
  return `/pass?welcome=true&redirect_url=${encodeURIComponent(target)}`;
}