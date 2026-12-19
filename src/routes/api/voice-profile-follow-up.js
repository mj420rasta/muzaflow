import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";

const READY_STATUS = "Ready for Production";
const SAMPLES_NEEDED = 10;

// Wywoływane przez przepływ po 24 godzinach od utworzenia profilu głosu:
// liczy próbki, ustawia status gotowości i zwraca dane do e-maili.
export const Route = createFileRoute("/api/voice-profile-follow-up")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request, context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json().catch(() => null);
        const profileId = typeof body?.profileId === "string" ? body.profileId.trim() : "";
        if (!profileId || profileId.length > 100) {
          return Response.json({ error: "profileId is required" }, { status: 400 });
        }

        const service = context.getBase44().asServiceRole;
        const notFound = (error) => {
          if (error?.status === 404) return null;
          throw error;
        };

        const profile = await service.entities.VoiceProfile.get(profileId).catch(notFound);
        if (!profile) return Response.json({ error: "Profile not found" }, { status: 404 });

        const samples = Array.isArray(profile.samples) ? profile.samples.filter(Boolean) : [];
        const sampleCount = samples.length || (profile.sample_uri ? 1 : 0);
        const readyForProduction = sampleCount >= SAMPLES_NEEDED;
        const status = readyForProduction ? READY_STATUS : profile.status || "Draft";

        if (readyForProduction && profile.status !== READY_STATUS) {
          await service.entities.VoiceProfile.update(profileId, { status: READY_STATUS });
        }

        const creator = profile.created_by_id
          ? await service.entities.User.get(profile.created_by_id).catch(notFound)
          : null;

        const createdAt = profile.created_date
          ? new Date(profile.created_date).toLocaleString("pl-PL", {
              timeZone: "Europe/Warsaw",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "brak";

        return Response.json({
          profileName: profile.name || "Profil głosu",
          sampleCount,
          samplesNeeded: SAMPLES_NEEDED,
          missingCount: Math.max(SAMPLES_NEEDED - sampleCount, 0),
          readyForProduction,
          profileStatus: status,
          profileKind: profile.kind === "recorded" ? "z próbką nagrania" : "z opisu",
          profileGender: profile.gender || "brak",
          profileTags: (profile.tags || []).join(", ") || "brak",
          profileDescription: profile.description || "brak",
          createdAt,
          creatorName: creator?.full_name || "Nieznany użytkownik",
          creatorEmail: creator?.email || "",
          creatorRole: creator?.role || "user",
          creatorIsAdmin: creator?.role === "admin",
        });
      },
    },
  },
});