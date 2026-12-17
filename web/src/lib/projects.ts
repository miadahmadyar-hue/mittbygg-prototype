"use client";

import { useCallback, useRef, useSyncExternalStore, type SetStateAction } from "react";
import { usePathname } from "next/navigation";

const PREFIX = "soknadsklar:draft:v1:";
const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();
let revision = 0;
let storageFailed = false;
function notify() { revision++; listeners.forEach((fn) => fn()); }
function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = () => { cache.clear(); notify(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

// Transient network states are never restored after a reload.
function durable(value: unknown): unknown {
  const phase = value as { kind?: string; result?: unknown } | null;
  if (phase?.kind === "loading") return undefined;
  if (phase?.kind === "sending" || phase?.kind === "betaling") return { kind: "result", result: phase.result };
  return value;
}

export function useDraftState<T>(slot: string, initial: T): [T, (value: SetStateAction<T>) => void] {
  const path = decodeURI(usePathname());
  const key = `${PREFIX}${path}:${slot}`;
  const initialRef = useRef(initial);
  const read = useCallback((): T => {
    if (cache.has(key)) return cache.get(key) as T;
    let value = initialRef.current;
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const entry = JSON.parse(saved);
        if (entry && typeof entry.value === "object" && entry.value !== null) {
          value = { ...initialRef.current, ...entry.value } as T;
          // Older switches silently meant "no". Ask those questions explicitly
          // after upgrading, while retaining the customer's other draft answers.
          if (slot === "data" && entry.schemaVersion !== 2) {
            const updated = value as Record<string, unknown>;
            for (const [field, fallback] of Object.entries(initialRef.current as object)) {
              if (fallback === null && typeof updated[field] === "boolean") updated[field] = null;
            }
          }
        }
        const propertyId = decodeURIComponent(path.split("/")[2] ?? "");
        const facts = JSON.parse(localStorage.getItem(`property_confirmed_${propertyId}`) ?? "null");
        if (slot === "phase" && facts?.confirmedAt > entry.updated) value = initialRef.current;
      }
    } catch { /* Corrupt or unavailable storage starts a fresh draft. */ }
    cache.set(key, value);
    return value;
  }, [key, path, slot]);
  const value = useSyncExternalStore(subscribe, read, () => initialRef.current);
  const setValue = useCallback((action: SetStateAction<T>) => {
    const next = typeof action === "function" ? (action as (prev: T) => T)(read()) : action;
    cache.set(key, next);
    const saved = durable(next);
    if (saved !== undefined) {
      try {
        localStorage.setItem(key, JSON.stringify({ value: saved, schemaVersion: 2, updated: new Date().toISOString() }));
        storageFailed = false;
      } catch { storageFailed = true; }
    }
    notify();
  }, [key, read]);
  return [value, setValue];
}

export function invalidateProjectCache() { cache.clear(); notify(); }

// Transfer only intake context; preserve existing form answers, reviews and case notes.
export function saveChatEntry(propertyId: string, slug: string, value: unknown) {
  const key = `${PREFIX}/property/${propertyId}/tiltak/${slug}:entryChat`;
  localStorage.setItem(key, JSON.stringify({ value, schemaVersion: 2, updated: new Date().toISOString() }));
  cache.delete(key);
  notify();
}

export function useStorageFailure() {
  return useSyncExternalStore(subscribe, () => storageFailed, () => false);
}

export function useProjectRevision() {
  return useSyncExternalStore(subscribe, () => revision, () => -1);
}

export function listProjects(propertyId: string) {
  const start = `${PREFIX}/property/${propertyId}/tiltak/`;
  const projects = new Map<string, { path: string; slug: string; updated: string; ready: boolean; caseId?: string }>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (!key.startsWith(start)) continue;
      const path = key.slice(PREFIX.length, key.lastIndexOf(":"));
      const saved = JSON.parse(localStorage.getItem(key)!);
      if (!saved?.updated || typeof saved.updated !== "string") continue;
      const prev = projects.get(path);
      projects.set(path, { path, slug: path.split("/").pop()!, updated: saved.updated > (prev?.updated ?? "") ? saved.updated : prev!.updated, ready: prev?.ready || ["sent", "result"].includes(saved.value?.kind), caseId: key.endsWith(":caseReceipt") && typeof saved.value?.caseId === "string" ? saved.value.caseId : prev?.caseId });
    }
  } catch { /* Storage is optional. */ }
  return [...projects.values()].sort((a, b) => b.updated.localeCompare(a.updated));
}

export function listPropertyIds(): string[] {
  const ids = new Set<string>();
  try {
    for (const key of Object.keys(localStorage)) {
      const id = key.startsWith(PREFIX + "/property/") ? key.slice(PREFIX.length).split("/")[2]?.split(":")[0]
        : key.startsWith("property_v2_") ? key.slice("property_v2_".length) : null;
      if (id && /^[\wÆØÅæøå-]+$/.test(id)) ids.add(id);
    }
  } catch { /* No local projects available. */ }
  return [...ids].map(id => ({ id, updated: listProjects(id)[0]?.updated ?? "" }))
    .sort((a,b) => b.updated.localeCompare(a.updated)).map(item => item.id);
}

export function forgetProperty(id: string) {
  const prefix = PREFIX + "/property/" + id;
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(prefix + "/") || key.startsWith(prefix + ":") ||
        key === "property_v2_" + id || key === "property_confirmed_" + id) localStorage.removeItem(key);
  }
  sessionStorage.removeItem("property_v2_" + id);
  invalidateProjectCache();
}
