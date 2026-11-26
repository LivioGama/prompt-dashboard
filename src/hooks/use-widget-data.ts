import { useQuery } from "@tanstack/react-query";
import { fetchWidgetData } from "@/lib/client/api";
import type { Widget } from "@/lib/spec/schema";

export const useWidgetData = (widget: Widget) => {
  const { data, isPending: isLoading, isFetching } = useQuery({
    queryKey: ["widget-data", widget],
    queryFn: () => fetchWidgetData(widget),
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  return { data, isLoading, isFetching };
};
