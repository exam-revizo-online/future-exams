import { ClerkProvider, useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import type { ReactNode } from "react";

export function ClerkAuthProvider({
  publishableKey,
  children,
}: {
  publishableKey: string;
  children: ReactNode;
}) {
  if (!publishableKey) {
    // No key configured yet — render children without Clerk so the app
    // continues to work with the existing Supabase auth flow.
    return <>{children}</>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      {children}
    </ClerkProvider>
  );
}
