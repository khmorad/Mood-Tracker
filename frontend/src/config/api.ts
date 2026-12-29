// The browser only talks to the website's own /api routes. Those add the login
// token and call the backend (see utils/backend.ts).
export const API_ENDPOINTS = {
  EMOTIONS_DASHBOARD: (userId: string, days: number = 30) =>
    `/api/emotions/dashboard/${encodeURIComponent(userId)}?days=${days}`,
};

export const apiClient = {
  async get(url: string) {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  },
};
