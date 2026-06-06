import { useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";

/**
 * Clerk-backed auth hook. Mimics the previous Supabase shape so existing
 * call sites (`user`, `user.id`, `user.email`, `user.user_metadata.display_name`,
 * `loading`) continue to work.
 */
export function useAuth() {
  const { isLoaded, isSignedIn } = useClerkAuth();
  const { user: clerkUser } = useUser();

  const user = isSignedIn && clerkUser
    ? {
        id: clerkUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress ?? "",
        user_metadata: {
          display_name:
            clerkUser.fullName ??
            clerkUser.firstName ??
            clerkUser.username ??
            clerkUser.primaryEmailAddress?.emailAddress?.split("@")[0] ??
            "",
          avatar_url: clerkUser.imageUrl,
        },
      }
    : null;

  return { user, session: user ? { user } : null, loading: !isLoaded } as const;
}
