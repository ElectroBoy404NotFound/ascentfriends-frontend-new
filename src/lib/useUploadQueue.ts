import { useCallback, useEffect, useRef, useState } from "react";
import { api, errMsg } from "@/lib/nidofy";
import type { FileInfo } from "@/lib/types";

const CONCURRENCY = 3;
const MB = 1024 * 1024; // limits below mirror the backend
let nextKey = 0;

export interface UploadItem {
  key: string;
  file: File;
  preview: string;
  status: "queued" | "uploading" | "done" | "error";
  progress: number;
  fileId?: number;
  error?: string;
}

const discard = (item: UploadItem) => {
  if (item.fileId !== undefined) void api.del(`/uploads/${item.fileId}`).catch(() => undefined);
};

/** Uploads each file in its own request as soon as it is added. List order = page order. */
export function useUploadQueue({ material = false } = {}) {
  const max = material ? 100 : 20;
  const [items, setItems] = useState<UploadItem[]>([]);
  // The ref is the source of truth so async callbacks never see a stale list.
  const list = useRef<UploadItem[]>([]);
  const running = useRef(new Map<string, AbortController>());
  const keep = useRef(false);

  const commit = useCallback((next: UploadItem[]) => {
    list.current = next;
    setItems(next);
  }, []);

  const patch = useCallback(
    (key: string, change: Partial<UploadItem>) =>
      commit(list.current.map((i) => (i.key === key ? { ...i, ...change } : i))),
    [commit],
  );

  const pump = useCallback(() => {
    while (running.current.size < CONCURRENCY) {
      const item = list.current.find((i) => i.status === "queued");
      if (!item) return;
      const ctrl = new AbortController();
      running.current.set(item.key, ctrl);
      patch(item.key, { status: "uploading", progress: 0, error: undefined });

      const form = new FormData();
      form.append(material ? "file" : "image", item.file);
      api
        .upload<FileInfo>(material ? "/uploads?kind=material" : "/uploads", form, (progress) => patch(item.key, { progress }), ctrl.signal)
        .then((res) => {
          // removed while the server was still replying
          if (ctrl.signal.aborted) discard({ ...item, fileId: res.id });
          else patch(item.key, { status: "done", progress: 100, fileId: res.id });
        })
        .catch((e) => {
          if (!ctrl.signal.aborted) patch(item.key, { status: "error", error: errMsg(e) });
        })
        .finally(() => {
          running.current.delete(item.key);
          pump();
        });
    }
  }, [patch, material]);

  const add = useCallback(
    (files: File[]) => {
      const room = Math.max(0, max - list.current.length);
      const added = files.slice(0, room).map((file): UploadItem => {
        const limit = !material || file.type.startsWith("image/") ? 15 : 25;
        const tooBig = file.size > limit * MB;
        return {
          key: `upload-${++nextKey}`,
          file,
          preview: URL.createObjectURL(file),
          status: tooBig ? "error" : "queued",
          progress: 0,
          error: tooBig ? `Larger than ${limit} MB` : undefined,
        };
      });
      commit([...list.current, ...added]);
      pump();
      return files.length - added.length; // how many didn't fit
    },
    [commit, pump, max, material],
  );

  const remove = useCallback(
    (key: string) => {
      const item = list.current.find((i) => i.key === key);
      if (!item) return;
      running.current.get(key)?.abort();
      URL.revokeObjectURL(item.preview);
      discard(item);
      commit(list.current.filter((i) => i.key !== key));
    },
    [commit],
  );

  const retry = useCallback(
    (key: string) => {
      patch(key, { status: "queued", progress: 0, error: undefined });
      pump();
    },
    [patch, pump],
  );

  const move = useCallback(
    (index: number, delta: number) => {
      const j = index + delta;
      if (j < 0 || j >= list.current.length) return;
      const next = [...list.current];
      [next[index], next[j]] = [next[j], next[index]];
      commit(next);
    },
    [commit],
  );

  /** Empties the queue. Unsaved uploads are deleted from the server. */
  const reset = useCallback(() => {
    const old = list.current;
    commit([]);
    running.current.forEach((c) => c.abort());
    old.forEach((i) => {
      URL.revokeObjectURL(i.preview);
      if (!keep.current) discard(i);
    });
    keep.current = false;
  }, [commit]);

  /** Call with true while saving (and after success) so leaving the page doesn't delete the files. */
  const hold = useCallback((value: boolean) => {
    keep.current = value;
  }, []);

  useEffect(() => reset, [reset]);

  return {
    items,
    max,
    add,
    remove,
    retry,
    move,
    reset,
    hold,
    ready: items.every((i) => i.status === "done"),
    failed: items.filter((i) => i.status === "error").length,
    uploading: items.filter((i) => i.status === "queued" || i.status === "uploading").length,
    fileIds: items.flatMap((i) => (i.fileId === undefined ? [] : [i.fileId])),
  };
}

export type UploadQueue = ReturnType<typeof useUploadQueue>;
