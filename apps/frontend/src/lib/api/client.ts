import {
  ApiClientError,
  type ApiFieldError,
  type ApiResponse,
  type ListQuery,
  type PaginatedApiResponse,
  type PaginatedResult,
} from "./types";

export const BASE_URL = "";

function parseFieldErrors(value: unknown): ApiFieldError[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is ApiFieldError =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as ApiFieldError).field === "string" &&
      typeof (item as ApiFieldError).message === "string",
  );
}

/** Formats backend structured field errors into readable user-facing text. */
function formatErrorMessage(raw: string, errors: ApiFieldError[]): string {
  if (errors.length > 0) {
    return errors
      .map((issue) => {
        const cleanField = issue.field
          .replace(/^(body|query|params)\./, "")
          .trim();
        return cleanField ? `${cleanField}: ${issue.message}` : issue.message;
      })
      .join(" · ");
  }
  return raw.trim();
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
    let errors: ApiFieldError[] = [];
    if (text) {
      try {
        const body = JSON.parse(text);
        if (typeof body?.statusCode === "number") {
          statusCode = body.statusCode;
        }
        errors = parseFieldErrors(body?.errors);
        if (body?.message) {
          message = formatErrorMessage(String(body.message), errors);
        } else if (errors.length > 0) {
          message = formatErrorMessage(message, errors);
        }
      } catch {
        // ignore parse error
      }
    }
    throw new ApiClientError(statusCode, message, errors);
  }

  if (!text) {
    return null;
  }

  const body = JSON.parse(text) as
    | T
    | {
        success?: boolean;
        statusCode?: number;
        message?: string;
        errors?: unknown;
      };
  if (
    body &&
    typeof body === "object" &&
    "success" in body &&
    body.success === false
  ) {
    const errors = parseFieldErrors(body.errors);
    throw new ApiClientError(
      typeof body.statusCode === "number" ? body.statusCode : res.status,
      formatErrorMessage(
        typeof body.message === "string" ? body.message : "Request failed",
        errors,
      ),
      errors,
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
  query: ListQuery & Record<string, string | number | undefined> = {},
  options: RequestInit = {},
): Promise<PaginatedResult<T | null>> {
  const page = query.page ?? 1;
  const offset = query.offset ?? 0;
  const params = new URLSearchParams({
    page: String(page),
    offset: String(offset),
  });
  for (const [key, value] of Object.entries(query)) {
    if (key === "page" || key === "offset" || value === undefined) continue;
    const str = String(value).trim();
    if (str) {
      params.set(key, str);
    }
  }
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
