import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DeleteButton, Empty, ErrorNote, Loading, PageHeader, Panel } from "@/components/common";
import { canManage, displayName, useMe } from "@/lib/auth";
import { api, errMsg, isNotFound } from "@/lib/nidofy";
import { queryClient } from "@/lib/queryClient";
import { fmtAgo } from "@/lib/format";
import type { Message, Paged } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Contract the backend will implement: GET /messages?page&size -> Paged<Message>, POST /messages {content}, DELETE /messages/{id}. */
export default function Messages() {
  const { data: me } = useMe();
  const [content, setContent] = useState("");
  const list = useQuery({
    queryKey: ["messages"],
    queryFn: () => api.get<Paged<Message>>("/messages?page=0&size=100"),
    retry: (n, e) => !isNotFound(e) && n < 2,
    refetchInterval: (q) => (q.state.error ? false : 15_000),
  });
  const post = useMutation({
    mutationFn: (c: string) => api.post<Message>("/messages", { content: c }),
    onSuccess: () => {
      setContent("");
      void queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const del = useMutation({
    mutationFn: (id: number) => api.del(`/messages/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["messages"] }),
    onError: (e) => toast.error(errMsg(e)),
  });
  const missing = isNotFound(list.error);
  const items = [...(list.data?.items ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // keep the newest message in view
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = items.at(-1)?.id;
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (content.trim()) post.mutate(content.trim());
  };

  return (
    <>
      <PageHeader title="Message Board" crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Messages" }]} />
      {missing && (
        <div className="mb-4 rounded border border-[#ffecb5] bg-[#fff3cd] px-4 py-3 text-sm text-[#664d03]" data-testid="messages-endpoint-missing">
          The message board isn't switched on in the backend yet. It will work as soon as <code className="font-mono">GET/POST /messages</code> is live.
        </div>
      )}
      <Panel title="Batch chatter" testid="messages-panel">
        <div ref={listRef} className="h-[55vh] space-y-3 overflow-y-auto pr-1" data-testid="messages-list">
          {list.isLoading ? <Loading /> : list.error && !missing ? <ErrorNote error={list.error} /> : !items.length ? <Empty text="No messages yet. Say hi!" /> : items.map((m) => {
            const own = m.author?.id === me?.id;
            return (
              <div key={m.id} className={cn("flex", own ? "justify-end" : "justify-start")} data-testid={`message-${m.id}`}>
                <div className={cn("group max-w-[80%] animate-rise rounded-lg px-3.5 py-2", own ? "bg-primary text-white" : "border bg-[#f8f9fa]")}>
                  <div className={cn("mb-0.5 flex items-center gap-2 text-xs", own ? "text-white/75" : "text-muted-foreground")}>
                    <b>{own ? "You" : displayName(m.author)}</b> · {fmtAgo(m.createdAt)}
                    {canManage(me, m.author) && (
                      <span className="opacity-0 transition-opacity group-hover:opacity-100">
                        <DeleteButton size="xs" label="" title="Delete message?" onConfirm={() => del.mutateAsync(m.id)} testid={`delete-message-${m.id}`} />
                      </span>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap break-words text-[15px]">{m.content}</div>
                </div>
              </div>
            );
          })}
        </div>
        <form onSubmit={submit} className="mt-4 flex gap-2 border-t pt-4">
          <Textarea
            value={content}
            maxLength={1000}
            rows={2}
            placeholder="Write a message…"
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) submit(e); }}
            className="min-h-0 resize-none"
            data-testid="message-input"
          />
          <Button type="submit" disabled={post.isPending || !content.trim()} className="h-auto" data-testid="message-send-button">
            {post.isPending ? <Loader2 className="animate-spin" /> : <Send />} Send
          </Button>
        </form>
      </Panel>
    </>
  );
}
