import { callBackend } from "@/utils/backend";

export async function GET() {
  return callBackend("/users/me");
}
