import { useQuery } from "@tanstack/react-query";
import { fetchGallery } from "@/lib/client/api";
import { GALLERY_KEY } from "@/lib/client/generation";

export const useGallery = () => {
  const { data, isPending: isLoading } = useQuery({ queryKey: GALLERY_KEY, queryFn: fetchGallery, refetchInterval: 30_000 });
  return { entries: data ?? [], isLoading };
};
