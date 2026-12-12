import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { getDb, persistDb } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { token?: string; password?: string };
    const token = body.token?.trim() || "";
    const password = body.password || "";

    if (!token || password.length < 8) {
      return NextResponse.json(
        { error: "Valid reset token and password (8+ characters) required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const record = db.resetTokens[token];
    if (!record || record.expiresAt < Date.now()) {
      return NextResponse.json(
        { error: "Reset token is invalid or has expired." },
        { status: 400 }
      );
    }

    const user = db.users.find(
      (u) => u.email.toLowerCase() === record.email.toLowerCase()
    );
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    user.passwordHash = hashPassword(password);
    delete db.resetTokens[token];
    persistDb(db);

    return NextResponse.json({ ok: true, message: "Password updated cleanly." });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
