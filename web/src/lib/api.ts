import type { DayInfo, DayPlan, UploadPlan } from "./types";

/** The deployed API. Used by production builds unless NEXT_PUBLIC_API_URL overrides it (the host
 * we deploy to doesn't pass env vars into the build, so this can't come from the environment). */
const PRODUCTION_API = "https://whale-api.deployxa.online";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? PRODUCTION_API : "http://localhost:8790")
).replace(/\/$/, "");

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {
      /* keep status text */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export class ApiUnreachable extends Error {}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiUnreachable(`Can't reach the Whale API at ${API_URL}.`);
  }
  return json<T>(res);
}

export const getDays = (signal?: AbortSignal) => call<{ days: DayInfo[] }>("/api/days", { signal });

export const getDay = (date: string, costRatio: number, wastePenalty: number, signal?: AbortSignal) =>
  call<DayPlan>(`/api/day/${date}?cost_ratio=${costRatio}&waste_penalty=${wastePenalty}`, { signal });

export const uploadCsv = (file: File, costRatio: number, wastePenalty: number) => {
  const body = new FormData();
  body.append("file", file);
  return call<UploadPlan>(`/api/upload?cost_ratio=${costRatio}&waste_penalty=${wastePenalty}`, {
    method: "POST",
    body,
  });
};
