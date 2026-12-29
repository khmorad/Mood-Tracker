import { callBackend } from "@/utils/backend";
import { NextResponse } from "next/server";

export async function POST() {
  const response = await callBackend("/users/refresh-jwt", "POST");
  if (!response.ok) return response;

  const data = await response.json();
  const nextResponse = NextResponse.json(data);
  nextResponse.cookies.set("access_token", data.access_token, {
    httpOnly: false,
    secure: Boolean(process.env.VERCEL),
    sameSite: "lax",
    maxAge: 1800,
    path: "/",
  });
  return nextResponse;
}
