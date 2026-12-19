import { createFileRoute } from "@tanstack/react-router";

// Tymczasowa sonda: podsumowuje modele udostępniane przez bramę AI.
export const Route = createFileRoute("/api/probe-gateway")({
  server: {
    handlers: {
      GET: async ({ context }) => {
        const { baseURL, token, headers } = context.getBase44().asServiceRole.aiGateway.connection();
        const get = async (path) => {
          const res = await fetch(`${baseURL}${path}`, {
            headers: { ...headers, Authorization: `Bearer ${token}` },
          });
          const text = await res.text();
          let parsed = null;
          try {
            parsed = JSON.parse(text);
          } catch {
            parsed = { raw: text.slice(0, 500) };
          }
          return { status: res.status, parsed };
        };
        const speech = await get("/audio/speech/models");
        const music = await get("/audio/music/models");
        const all = await get("/models");
        const candidates = {};
        for (const path of ["/audio/voices", "/audio/voice-clone", "/audio/clone", "/audio/music"]) {
          const res = await fetch(`${baseURL}${path}`, {
            method: "OPTIONS",
            headers: { ...headers, Authorization: `Bearer ${token}` },
          });
          candidates[path] = res.status;
        }
        const summarize = (result) => ({
          status: result.status,
          ids: (result.parsed?.items || []).map((item) => ({
            id: item.id,
            keys: Object.keys(item).join(","),
          })),
          raw: result.parsed?.raw,
        });
        return Response.json({
          speech: summarize(speech),
          music: summarize(music),
          all: summarize(all),
          candidates,
        });
      },
    },
  },
});