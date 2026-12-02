const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";
const tokenKey = "fitness_token";

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function getToken() {
  return localStorage.getItem(tokenKey);
}

function setToken(token: string) {
  localStorage.setItem(tokenKey, token);
}

function clearToken() {
  localStorage.removeItem(tokenKey);
}

async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorBody: unknown = errorText;
    let message = "Request failed";

    if (errorText) {
      try {
        errorBody = JSON.parse(errorText);
        const parsedMessage =
          typeof errorBody === "object" && errorBody !== null
            ? (errorBody as { message?: string | string[] }).message
            : undefined;

        if (Array.isArray(parsedMessage)) {
          message = parsedMessage.join(", ");
        } else if (typeof parsedMessage === "string") {
          message = parsedMessage;
        } else {
          message = errorText;
        }
      } catch {
        message = errorText;
      }
    }

    throw new ApiError(message, response.status, errorBody);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const authApi = {
  login: (email: string, password: string) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: any) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: () => request("/auth/me"),
};

export const userApi = {
  updateProfile: (payload: any) =>
    request("/users/me", { method: "PUT", body: JSON.stringify(payload) }),
};

export const productsApi = {
  listProducts: (search: string) =>
    request(`/products?search=${encodeURIComponent(search)}`),
  scanBarcode: (barcode: string) => request(`/products/barcode/${barcode}`),
  createProduct: (payload: any) =>
    request("/products", { method: "POST", body: JSON.stringify(payload) }),
};

export const foodsApi = {
  listProducts: (search?: string) =>
    request(`/foods?search=${encodeURIComponent(search || "")}`),
  listUnifiedFoods: (search?: string, tab?: string) =>
    request(
      `/foods/unified?search=${encodeURIComponent(search || "")}&tab=${tab || "everything"}`,
    ),
  createIngredient: (payload: any) =>
    request("/foods/ingredient", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateIngredient: (id: string, payload: any) =>
    request(`/foods/ingredient/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteIngredient: (id: string) =>
    request(`/foods/ingredient/${id}`, { method: "DELETE" }),
  createBarcodeProduct: (payload: any) =>
    request("/foods/barcode", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  scanBarcode: (barcode: string) => request(`/foods/barcode/${barcode}`),
  getById: (id: string) => request(`/foods/${id}`),
};

export const mealsApi = {
  listMeals: () => request("/meals"),
  getMeal: (id: string) => request(`/meals/${id}`),
  createMeal: (payload: any) =>
    request("/meals", { method: "POST", body: JSON.stringify(payload) }),
  updateMeal: (id: string, payload: any) =>
    request(`/meals/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteMeal: (id: string) => request(`/meals/${id}`, { method: "DELETE" }),
};

export const logsApi = {
  getDashboard: (date: string) =>
    request(`/logs/dashboard?date=${encodeURIComponent(date)}`),
  getProgress: (startDate: string, endDate: string) =>
    request(
      `/logs/progress?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
    ),
  /**
   * Logs an entry. Offline (or when the network request itself fails) the
   * entry is queued locally and sent later; the result is { queued: true }.
   */
  addEntry: async (payload: any) => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return offlineQueue.add(payload);
    }
    try {
      return await request("/logs/add-entry", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (error) {
      // fetch() rejects with TypeError only for network failures
      if (error instanceof TypeError) return offlineQueue.add(payload);
      throw error;
    }
  },
  updateEntry: (entryId: string, payload: any) =>
    request(`/logs/entry/${entryId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteEntry: (entryId: string) =>
    request(`/logs/entry/${entryId}`, { method: "DELETE" }),
  toggleWorkout: (payload: any) =>
    request("/logs/toggle-workout", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getRecentFoods: (limit = 12) => request(`/logs/recent-foods?limit=${limit}`),
  copyEntries: (payload: {
    fromDate: string;
    toDate: string;
    entryIds?: string[];
    mealSlot?: string;
  }) =>
    request("/logs/copy", { method: "POST", body: JSON.stringify(payload) }),
};

export const weightsApi = {
  list: (days = 120) => request(`/weights?days=${days}`),
  insights: () => request("/weights/insights"),
  save: (payload: { date: string; weightKg: number }) =>
    request("/weights", { method: "POST", body: JSON.stringify(payload) }),
  remove: (id: string) => request(`/weights/${id}`, { method: "DELETE" }),
};

export const aiApi = {
  status: () => request("/ai/status"),
  parseMeal: (payload: { text?: string; image?: string }) =>
    request("/ai/parse-meal", { method: "POST", body: JSON.stringify(payload) }),
};

export const storage = {
  getToken,
  setToken,
  clearToken,
};

/* ------------------------------------------------------------------ */
/* Offline queue for food logs                                         */
/* ------------------------------------------------------------------ */

const queueKey = "ft_offline_queue";
export const QUEUE_EVENT = "ft-queue-change";
export const SYNCED_EVENT = "ft-synced";

type QueuedEntry = { id: string; payload: any; queuedAt: number };

function readQueue(): QueuedEntry[] {
  try {
    return JSON.parse(localStorage.getItem(queueKey) || "[]");
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedEntry[]) {
  try {
    localStorage.setItem(queueKey, JSON.stringify(queue));
  } catch {
    // storage full or unavailable: nothing else we can do offline
  }
  window.dispatchEvent(new Event(QUEUE_EVENT));
}

let flushing = false;

export const offlineQueue = {
  size: () => readQueue().length,

  add(payload: any) {
    const queue = readQueue();
    queue.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      payload,
      queuedAt: Date.now(),
    });
    writeQueue(queue);
    return { queued: true as const };
  },

  /** Send queued entries in order. Stops at the first network failure. */
  async flush() {
    if (flushing || !getToken()) return 0;
    flushing = true;
    let sent = 0;
    try {
      for (;;) {
        const [next] = readQueue();
        if (!next) break;
        try {
          await request("/logs/add-entry", {
            method: "POST",
            body: JSON.stringify(next.payload),
          });
          sent++;
        } catch (error) {
          if (error instanceof TypeError) break; // still offline
          // The server rejected it (e.g. the food was deleted): drop it so
          // the queue can't get stuck.
        }
        writeQueue(readQueue().filter((item) => item.id !== next.id));
      }
    } finally {
      flushing = false;
    }
    if (sent > 0) window.dispatchEvent(new Event(SYNCED_EVENT));
    return sent;
  },
};
