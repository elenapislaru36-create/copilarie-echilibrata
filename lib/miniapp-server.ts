import { isClientStage } from "./crm";
import type { MiniAppRequest } from "./miniapp";
import { createSupabaseSecretClient } from "./supabase/secret";

/*
 * Mini App, partea de server: citește DOAR cererile utilizatorului Telegram verificat.
 * Folosește cheia secretă Supabase (tabelul clients e închis pentru vizitatori prin RLS),
 * deci filtrul pe telegram_user_id de aici este cel care desparte datele utilizatorilor.
 */

export async function loadUserRequests(telegramUserId: number): Promise<MiniAppRequest[] | null> {
  const supabase = createSupabaseSecretClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("clients")
    .select("id, created_at, stage, message")
    .eq("source", "telegram")
    .eq("telegram_user_id", telegramUserId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("[mini-app] Eroare la citirea cererilor:", error);
    return null;
  }

  return (data ?? []).flatMap((row) =>
    isClientStage(row.stage)
      ? [
          {
            id: row.id as string,
            createdAt: row.created_at as string,
            stage: row.stage,
            summary: String(row.message ?? "")
              .split("\n")
              .slice(0, 2)
              .map((line) => line.replace(/^[^:]+:\s*/, ""))
              .join(" · "),
          },
        ]
      : [],
  );
}
