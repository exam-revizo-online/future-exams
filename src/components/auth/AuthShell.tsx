import { Link } from "@tanstack/react-router";
import { SignIn, SignUp } from "@clerk/tanstack-react-start";
import { Logo } from "@/components/revizo/Logo";
import { signupPlanTarget } from "@/lib/signup-plan-choice";

/** Shared branded frame for the Clerk auth screens. */
function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.3),transparent_60%)] blur-3xl" />
      <div className="absolute bottom-0 -left-32 h-96 w-96 rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.25),transparent_60%)] blur-3xl" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} withWordmark />
        </Link>
        <div className="flex justify-center">{children}</div>
      </div>
    </div>
  );
}

export function resolveAuthTarget(redirectUrl?: string) {
  if (!redirectUrl || !redirectUrl.startsWith("/")) return "/dashboard";
  // Reject network-path ("//host") and backslash ("/\\host") forms that leave the site.
  if (redirectUrl.startsWith("//") || redirectUrl.includes("\\") || /[\u0000-\u001f]/.test(redirectUrl)) {
    return "/dashboard";
  }
  return redirectUrl;
}

export function SignInScreen({ target }: { target: string }) {
  return (
    <AuthShell>
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl={target} forceRedirectUrl={target} />
    </AuthShell>
  );
}

export function SignUpScreen({ target }: { target: string }) {
  return (
    <AuthShell>
      <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl={signupPlanTarget(target)} forceRedirectUrl={signupPlanTarget(target)} />
    </AuthShell>
  );
}
