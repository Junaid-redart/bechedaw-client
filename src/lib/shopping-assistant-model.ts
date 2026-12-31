import { authenticatedApiRequest, type AuthenticatedApiRequestOptions } from "./authenticated-api";

export interface AssistantRecommendation {
  id: string;
  href: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  category: string;
  sellerName: string;
}

export interface AssistantApiResponse {
  answer: string;
  recommendations: AssistantRecommendation[];
  categorySuggestions: Array<{ id: string; name: string }>;
}

export type AssistantApiRequest = <T>(
  path: string,
  init?: RequestInit,
  options?: AuthenticatedApiRequestOptions,
) => Promise<T>;

const assistantRequestTimeoutMs = 150_000;

export function requestAssistantAnswer(
  message: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
  request: AssistantApiRequest = authenticatedApiRequest,
): Promise<AssistantApiResponse> {
  return request<AssistantApiResponse>("/assistant", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  }, { timeoutMs: assistantRequestTimeoutMs });
}

export function hasAssistantSearchResults(response: AssistantApiResponse): boolean {
  return response.recommendations.length > 0;
}
