import { createServerFn } from "@tanstack/react-start";

export const getClerkPublishableKey = createServerFn({ method: "GET" }).handler(
  async () => {
    const key = process.env.CLERK_PUBLISHABLE_KEY ?? "";
    return { publishableKey: key };
  },
);
