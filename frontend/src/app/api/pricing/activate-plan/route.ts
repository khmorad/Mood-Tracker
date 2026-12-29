import { NextRequest } from "next/server";
import { callBackend } from "@/utils/backend";

export async function POST(request: NextRequest) {
  const { plan } = await request.json();
  return callBackend("/api/pricing/activate-plan", "POST", { plan });
}
