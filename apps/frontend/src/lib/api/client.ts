import {
  ApiClientError,
  type ApiResponse,
  type ListQuery,
  type PaginatedApiResponse,
  type PaginatedResult,
} from "./types";

export const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL as string;

/** Formats backend Zod validation arrays into readable user-facing text. */
function formatErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[")) return trimmed;
  try {
    const parsed = JSON.parse(trimmed) as Array<{
      field?: string;
      message?: string;
    }>;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .map((issue) => {
          const cleanField = issue.field
            ?.replace(/^(body|query|params)\./, "")
            .trim();
          return cleanField
            ? `${cleanField}: ${issue.message ?? "Invalid value"}`
            : (issue.message ?? "Invalid value");
        })
        .join(" · ");
    }
  } catch {
    // Fall back to raw message.
  }
  return trimmed;
}

async function requestRaw<T>(
  path: string,
  options: RequestInit = {},
): Promise<T | null> {
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (res.status === 204) {
    return null;
  }

  const text = await res.text();

  if (!res.ok) {
    let message = res.statusText || `Request failed (${res.status})`;
    let statusCode = res.status;
    if (text) {
      try {
        const body = JSON.parse(text);
        if (typeof body?.statusCode === "number") {
          statusCode = body.statusCode;
        }
        if (body?.message) {
          message = formatErrorMessage(String(body.message));
        }
      } catch {
        // ignore parse error
      }
    }
    throw new ApiClientError(statusCode, message);
  }

  if (!text) {
    return null;
  }

  const body = JSON.parse(text) as
    | T
    | { success?: boolean; statusCode?: number; message?: string };
  if (
    body &&
    typeof body === "object" &&
    "success" in body &&
    body.success === false
  ) {
    throw new ApiClientError(
      typeof body.statusCode === "number" ? body.statusCode : res.status,
      typeof body.message === "string"
        ? formatErrorMessage(body.message)
        : "Request failed",
    );
  }

  return body as T;
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T | null> {
  const body = await requestRaw<ApiResponse<T>>(path, options);
  if (body === null) {
    return null;
  }
  return body.data ?? null;
}

export async function requestPaginated<T>(
  path: string,
  query: ListQuery = {},
  options: RequestInit = {},
): Promise<PaginatedResult<T | null>> {
  const page = query.page ?? 1;
  const offset = query.offset ?? 0;
  const params = new URLSearchParams({
    page: String(page),
    offset: String(offset),
  });
  const body = await requestRaw<PaginatedApiResponse<T>>(
    `${path}?${params.toString()}`,
    options,
  );
  return {
    data: body?.data ?? null,
    pagination: body?.pagination ?? {
      page,
      offset,
      pageSize: 10,
      totalPages: 0,
      totalItems: 0,
    },
  };
}
