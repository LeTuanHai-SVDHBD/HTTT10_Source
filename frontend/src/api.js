export const ACCESS_TOKEN_KEY = "httt10_access_token";

export function client({ onExpired } = {}) {
  return async (path, method = "GET", body, options = {}) => {
    const token = window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
    const response = await fetch("/api/v1" + path, {
      method,
      credentials: "omit",
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body && !(body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...(options.key ? { "Idempotency-Key": options.key } : {}),
      },
      ...(body
        ? { body: body instanceof FormData ? body : JSON.stringify(body) }
        : {}),
    });
    const data =
      response.status === 204
        ? null
        : response.ok && options.blob
          ? await response.blob()
          : await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401) onExpired?.();
      const fields = data?.error?.field_errors
        ?.map((f) => f.path.replace(/^body\./, ""))
        .join(", ");
      const error = new Error(
        (data?.error?.message ||
          "Không kết nối được dịch vụ. Vui lòng thử lại.") +
          (fields ? " Kiểm tra: " + fields + "." : ""),
      );
      error.code = data?.error?.code;
      error.info = data?.error;
      error.status = response.status;
      throw error;
    }
    return data;
  };
}

// Selectors follow pagination instead of silently dropping records after 100.
export async function allPages(api, path) {
  let items = [],
    page = 1,
    result;
  do {
    result = await api(
      `${path}${path.includes("?") ? "&" : "?"}page=${page++}&page_size=100`,
    );
    items.push(...result.items);
  } while (items.length < result.total && result.items.length);
  return items;
}
export const roles = {
  EMPLOYEE: "Nhân viên",
  APPROVER: "Người phê duyệt",
  ADMIN: "Quản trị viên",
};
export const localInput = (value = new Date()) => {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export const stamp = (value) =>
  new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });

// getRandomValues also works on HTTP LAN origins where randomUUID is unavailable.
export function commandKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
