import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getAdminStatus } from "@/lib/admin/admin.functions";

/**
 * Client-side helper for showing/hiding admin affordances.
 * IMPORTANT: this is UX only. Every admin server function re-checks the role
 * on the server via `assertAdmin`, so bypassing this hook does nothing.
 */
export function useAdminStatus() {
  const fetchStatus = useServerFn(getAdminStatus);
  const [state, setState] = useState<{ loading: boolean; isAdmin: boolean }>({
    loading: true,
    isAdmin: false,
  });

  useEffect(() => {
    let cancelled = false;
    fetchStatus()
      .then((r) => !cancelled && setState({ loading: false, isAdmin: !!r?.isAdmin }))
      .catch(() => !cancelled && setState({ loading: false, isAdmin: false }));
    return () => { cancelled = true; };
  }, [fetchStatus]);

  return state;
}
