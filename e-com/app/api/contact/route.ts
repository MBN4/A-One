import { NextRequest, NextResponse } from "next/server";
import * as contact from "@/server/services/contact";
import { contactMessageSchema } from "@/server/validators/contact";
import { parseOrThrow } from "@/server/validators/parse";
import { errorResponse } from "@/server/utils/apiError";
import { enforceRateLimit, readJsonLimited } from "@/server/utils/request";

export async function POST(req: NextRequest) {
  try {
    const limited = await enforceRateLimit(req, "contact", 5, 60);
    if (limited) return limited;

    const input = parseOrThrow(contactMessageSchema, await readJsonLimited(req));
    const data = contact.submit(input);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
