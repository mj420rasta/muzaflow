import { useQuery } from "@tanstack/react-query";
import { getMyPlan } from "@/lib/plan-fns";

export const useMyPlan = () =>
  useQuery({
    queryKey: ["my-plan"],
    queryFn: () => getMyPlan(),
    staleTime: 0,
  });