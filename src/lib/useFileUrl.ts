import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/nidofy";

/** Files need the Authorization header, so fetch as a blob and expose an object URL. */
export function useFileUrl(url: string | null | undefined) {
  return useQuery({
    queryKey: ["file", url],
    queryFn: async () => URL.createObjectURL(await api.blob(url!)),
    enabled: !!url,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
  });
}
