import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/revizo/AuthShell";

export const Route = createFileRoute("/sign-in")({
  head: () => ({
    meta: [
      { title: "Sign in — Revizo" },
      { name: "description", content: "Sign in to your Revizo account." },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  return (
    <AuthShell
      mode="sign-in"
      title="Welcome back"
      subtitle="Pick up where you left off."
      footer={
        <>
          New to Revizo?{" "}
          <Link to="/sign-up" className="text-primary hover:underline">Create an account</Link>
        </>
      }
    />
  );
}
