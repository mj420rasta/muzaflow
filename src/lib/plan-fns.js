import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { loadAccount, planFor } from "@/lib/plan.server";

export const getMyPlan = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const account = await loadAccount(context.getBase44(), context.user);
    return planFor(context.user, account);
  });