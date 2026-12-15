import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

// Removes the caller's own account: their studio data and their app user.
// The account is always the signed-in caller — nothing is taken from the request.
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const userId = context.user.id;

    await service.entities.SongProject.deleteMany({ created_by_id: userId });
    await service.entities.VideoProject.deleteMany({ created_by_id: userId });
    await service.entities.VoiceProfile.deleteMany({ created_by_id: userId });
    await service.entities.Account.deleteMany({ user_id: userId });
    await service.entities.User.delete(userId);

    return { success: true };
  });