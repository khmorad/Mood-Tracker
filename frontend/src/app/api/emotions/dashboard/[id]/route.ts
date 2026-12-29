import { NextRequest } from "next/server";
import { callBackend } from "@/utils/backend";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const days = Number(req.nextUrl.searchParams.get("days")) || 30;
  return callBackend(`/emotions/dashboard/${encodeURIComponent(params.id)}?days=${days}`);
}
