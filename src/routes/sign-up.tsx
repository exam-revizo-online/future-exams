import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/revizo/AuthShell";

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [
      { title: "Sign up — Revizo" },
      { name: "description", content: "Create your Revizo account to track UK exam countdowns and unlock premium revision tools." },
    ],
  }),
  component: SignUp,
});

function SignUp() {
  return (
    <AuthShell
      mode="sign-up"
      title="Create your Revizo account"
      subtitle="Track exams, plan revision, unlock premium papers."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/sign-in" className="text-primary hover:underline">Sign in</Link>
        </>
      }
    />
  );
}
