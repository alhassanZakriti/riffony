import { z } from "zod";
import { dropRequest } from "@/lib/db/library";
import { asAdmin, readBody, refuse } from "@/lib/songs/respond";

const Body = z.object({ key: z.string().min(1).max(400) });

export const DELETE = (request: Request) =>
  asAdmin(request, async () => {
    const body = await readBody(request, Body);
    if (!body) return refuse(400, "Invalid request");
    await dropRequest(body.key);
    return new Response(null, { status: 204 });
  });
