import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, persistDb } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase() || "";
    if (!email) {
      return NextResponse.json(
        { error: "Please provide your account email." },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      // Security best practice: do not leak user existence, but keep demo flow clear
      return NextResponse.json({
        message:
          "If an account exists for that email, a password reset link has been generated.",
      });
    }

    const token = crypto.randomBytes(24).toString("hex");
    db.resetTokens[token] = {
      email: user.email,
      expiresAt: Date.now() + 1000 * 60 * 30, // 30 minutes
    };
    persistDb(db);

    return NextResponse.json({
      message:
        "Password reset link generated (Demo Mode — no external SMTP configured).",
      demoResetToken: token,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to create reset token." },
      { status: 500 }
    );
  }
}
