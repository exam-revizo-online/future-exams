/**
 * New Student Offer — client hooks.
 *
 * These only read what the server already decided; nothing here can change a
 * price. The quote hook is used to *display* the discounted total that the
 * checkout function recomputes server-side.
 */
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import {
  getMyWelcomeOffer,
  quoteWelcomeOffer,
  type WelcomeQuote,
} from "@/lib/welcome-offer.functions";
import type { WelcomeOfferState } from "@/lib/welcome-offer";

/** Authoritative offer state for the signed-in student (null when signed out). */
export function useWelcomeOffer() {
  const { user, loading } = useAuth();
  const fetchOffer = useServerFn(getMyWelcomeOffer);
  const query = useQuery<WelcomeOfferState>({
    queryKey: ["welcome-offer", user?.id ?? null],
    queryFn: () => fetchOffer(),
    enabled: !loading && !!user,
    staleTime: 60_000,
  });
  const offer = query.data ?? null;
  return {
    offer,
    isAvailable: offer?.status === "available",
    loading: query.isLoading,
  };
}

/** Server-priced quote for the product on screen. */
export function useWelcomeQuote(opts: {
  kind: "paper" | "bundle";
  amountPence: number;
  slug?: string;
  code?: string;
  enabled?: boolean;
}) {
  const { user, loading } = useAuth();
  const quote = useServerFn(quoteWelcomeOffer);
  const enabled = (opts.enabled ?? true) && !loading && !!user && opts.amountPence > 0;
  const query = useQuery<WelcomeQuote>({
    queryKey: [
      "welcome-quote",
      user?.id ?? null,
      opts.kind,
      opts.amountPence,
      opts.slug ?? null,
      opts.code ?? null,
    ],
    queryFn: () =>
      quote({
        data: {
          kind: opts.kind,
          amountPence: opts.amountPence,
          ...(opts.slug ? { slug: opts.slug } : {}),
          ...(opts.code ? { code: opts.code } : {}),
        },
      }),
    enabled,
    staleTime: 30_000,
  });
  return { quote: query.data ?? null, loading: query.isFetching };
}
