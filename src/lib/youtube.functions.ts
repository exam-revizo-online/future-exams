import { createServerFn } from "@tanstack/react-start";

export const getTutorChannels = createServerFn({ method: "GET" })
  .inputValidator((data: { handles: string[] }) => ({
    handles: (data?.handles ?? []).slice(0, 40).map(String),
  }))
  .handler(async ({ data }) => {
    const { getChannels } = await import("./youtube.server");
    return getChannels(data.handles);
  });
