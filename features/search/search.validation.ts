import { sanitizeUserString } from "@/lib/sanitize";

export const MAX_SEARCH_QUERY_LENGTH = 80;

export type SearchQueryValidationResult =
  | {
      query: "";
      status: "empty";
    }
  | {
      message: string;
      query: string;
      status: "invalid";
    }
  | {
      query: string;
      status: "valid";
    };

export function parseSearchQueryParam(
  value: string | string[] | undefined
): SearchQueryValidationResult {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const query = sanitizeUserString(rawValue ?? "");

  if (!query) {
    return {
      query: "",
      status: "empty"
    };
  }

  if (query.length > MAX_SEARCH_QUERY_LENGTH) {
    return {
      message: `Введите запрос до ${MAX_SEARCH_QUERY_LENGTH} символов.`,
      query,
      status: "invalid"
    };
  }

  return {
    query,
    status: "valid"
  };
}
