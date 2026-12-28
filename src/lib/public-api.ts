type ApiErrorResponse = {
  message?: string;
};

export async function publicApiRequest<T>(path: string): Promise<T> {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");
  if (!baseURL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured.");
  }

  const response = await fetch(`${baseURL}${path}`, { cache: "no-store" });
  if (response.status === 204) {
    return undefined as T;
  }
  const payload = await response.json() as ApiErrorResponse & T;
  if (!response.ok) {
    throw new Error(payload.message || "The marketplace request could not be completed.");
  }
  return payload;
}
