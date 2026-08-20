export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}

function getErrorMessage(payload) {
    if (payload?.message) {
        return payload.message;
    }

    const validationMessages = payload?.errors
        ? Object.values(payload.errors).flat()
        : [];

    return validationMessages[0] ?? "Request could not be completed.";
}

export async function apiRequest(url, options = {}) {
    const headers = new Headers(options.headers);

    if (options.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    let response;

    try {
        response = await fetch(url, {
            ...options,
            credentials: "same-origin",
            headers
        });
    } catch {
        throw new ApiError("Serverga ulanib bo‘lmadi. Keyinroq urinib ko‘ring.", 0);
    }

    const isJson = response.headers.get("content-type")?.includes("application/json");
    const payload = isJson ? await response.json() : null;

    if (!response.ok) {
        const error = new ApiError(getErrorMessage(payload), response.status);

        if (response.status === 401 && location.hash !== "#/login") {
            location.hash = "#/login";
        }

        throw error;
    }

    return payload;
}

export function escapeHtml(value) {
    const element = document.createElement("span");
    element.textContent = value ?? "";
    return element.innerHTML;
}
