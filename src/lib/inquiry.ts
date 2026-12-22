import { useSyncExternalStore } from "react";
import type { ServiceId } from "@/data/services";

/** Какво е избрал посетителят, преди да стигне до формата */
export type Inquiry = { service?: ServiceId; size?: string; note?: string };
let state: Inquiry = {};
const empty: Inquiry = {}, subs = new Set<() => void>();
export const setInquiry = (next: Inquiry) => { state = next; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
export const useInquiry = () => useSyncExternalStore(subscribe, () => state, () => empty);
