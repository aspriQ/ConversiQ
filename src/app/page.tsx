import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth";
import { getWorkspaceSnapshot } from "@/lib/store";
import { ConversiQApp } from "@/components/ConversiQApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  const snapshot = getWorkspaceSnapshot(
    session.userId,
    session.activeWorkspaceId
  );

  if (!snapshot) {
    redirect("/login");
  }

  return <ConversiQApp initialSnapshot={snapshot} />;
}
