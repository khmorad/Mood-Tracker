import { callBackend } from "@/utils/backend";

type Context = { params: { id: string } };

const path = ({ params }: Context) =>
  `/journal-entries/${encodeURIComponent(params.id)}`;

export async function GET(_req: Request, context: Context) {
  return callBackend(path(context));
}

export async function PUT(req: Request, context: Context) {
  return callBackend(path(context), "PUT", await req.json());
}

export async function DELETE(_req: Request, context: Context) {
  return callBackend(path(context), "DELETE");
}
