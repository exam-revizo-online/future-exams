import { Link, useNavigate, useRouterState, type LinkProps } from "@tanstack/react-router";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from "react";

type Props = LinkProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof LinkProps> & {
    children?: ReactNode;
  };

/**
 * Drop-in replacement for TanStack <Link> that prompts signed-out
 * users to sign in first, then bounces them back to the target route.
 */
export function ProtectedLink({ onClick, ...props }: Props) {
  const { isLoaded, isSignedIn } = useClerkAuth();
  const navigate = useNavigate();
  const location = useRouterState({ select: (s) => s.location });

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (isLoaded && !isSignedIn) {
      e.preventDefault();
      const target = (e.currentTarget as HTMLAnchorElement).getAttribute("href") || location.href;
      toast.info("Sign in to continue", {
        description: "Create a free account or sign in to access this page.",
      });
      navigate({
        to: "/sign-in/$",
        params: { _splat: "" },
        search: { redirect_url: target.startsWith("/") ? target : "/dashboard" },
      });
      return;
    }
    onClick?.(e);
  };

  return <Link {...(props as LinkProps)} onClick={handleClick} />;
}
