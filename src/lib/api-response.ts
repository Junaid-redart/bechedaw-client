export function parseApiResponsePayload(payload: string): unknown | undefined {
  if (!payload.trim()) return undefined;
  try {
    return JSON.parse(payload) as unknown;
  } catch {
    return undefined;
  }
}
