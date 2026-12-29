import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

// Calls the backend as the person who is logged in and passes its answer on
export async function callBackend(path: string, method = "GET", body?: unknown) {
  const token = cookies().get("access_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Please log in" }, { status: 401 });
  }

  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) {
      const error = typeof data.detail === "string" ? data.detail : "Request failed";
      return NextResponse.json({ ...data, error }, { status: response.status });
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error(`[Backend] ${method} failed:`, error);
    return NextResponse.json({ error: "The server could not be reached" }, { status: 502 });
  }
}
