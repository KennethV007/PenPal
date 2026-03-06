import { NextResponse } from "next/server";
import { z } from "zod";
import { addWaitlistLead } from "@/lib/store";
import { getPrisma } from "@/lib/prisma";

const bodySchema = z.object({
  email: z.string().email(),
  intentPlan: z.string().optional()
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    }

    try {
      const prisma = getPrisma();
      if (prisma) {
        const record = await prisma.waitlistLead.findUnique({
          where: { email: parsed.data.email.toLowerCase() }
        });

        if (record) {
          return NextResponse.json({ message: "Email is already on the waitlist." });
        }

        await prisma.waitlistLead.create({
          data: {
            email: parsed.data.email.toLowerCase(),
            intentPlan: parsed.data.intentPlan
          }
        });

        return NextResponse.json({ message: "You are on the waitlist. Thanks for joining." });
      }
    } catch {
      // Fall through to in-memory waitlist fallback.
    }

    {
      const result = addWaitlistLead(parsed.data.email, parsed.data.intentPlan);
      if (!result.created) {
        return NextResponse.json({ message: "Email is already on the waitlist." });
      }

      return NextResponse.json({ message: "You are on the waitlist. Thanks for joining." });
    }
  } catch {
    return NextResponse.json({ error: "Unable to submit waitlist request." }, { status: 500 });
  }
}
