import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { getAdminStatus } from "@/lib/admin/admin.functions";

/**
 * Client-side helper for showing/hiding admin affordances.
 * IMPORTANT: this is UX only. Every admin server function re-checks the role
 * on the server via `assertAdmin`, so bypassing this hook does nothing.
 *
 * The call only fires once Clerk has loaded a signed-in session: without a
 * session there is no bearer token to attach, and the server function rejects
 * the request with "Unauthorized: No authorization header provided".
 */
export function useAdminStatus() {
  const fetchStatus = useServerFn(getAdminStatus);
  const { isLoaded, isSignedIn } = useClerkAuth();
  const [state, setState] = useState<{ loading: boolean; isAdmin: boolean }>({
    loading: true,
    isAdmin: false,
  });

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setState({ loading: false, isAdmin: false });
      return;
    }

    let cancelled = false;
    fetchStatus()
      .then((r) => !cancelled && setState({ loading: false, isAdmin: !!r?.isAdmin }))
      .catch(() => !cancelled && setState({ loading: false, isAdmin: false }));
    return () => {
      cancelled = true;
    };
  }, [fetchStatus, isLoaded, isSignedIn]);

  return state;
}
