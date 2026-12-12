import { NextResponse } from "next/server";
import {
  getSessionCookieConfig,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { getDb, toSafeUser } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      demo?: boolean;
    };
    const db = getDb();

    let user;
    if (body.demo) {
      user = db.users.find((u) => u.email === "dilan@acmetech.io") || db.users[0];
    } else {
      const email = body.email?.trim().toLowerCase() || "";
      const password = body.password || "";
      if (!email || !password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }
      user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }
    }

    const membership = db.workspaceMembers.find((m) => m.userId === user.id);
    if (!membership) {
      return NextResponse.json(
        { error: "No workspace found for this account." },
        { status: 403 }
      );
    }

    const token = signSessionToken({
      userId: user.id,
      activeWorkspaceId: membership.workspaceId,
    });

    const res = NextResponse.json({
      user: toSafeUser(user),
      activeWorkspaceId: membership.workspaceId,
    });
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to process sign-in request." },
      { status: 500 }
    );
  }
}
