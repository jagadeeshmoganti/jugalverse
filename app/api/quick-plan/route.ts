import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { parseQuickPlan } from "@/lib/quick-plan";

export async function POST(request: NextRequest) {
  const commandToken = process.env.JUGALVERSE_COMMAND_TOKEN;
  const suppliedToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!commandToken || suppliedToken !== commandToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { command?: string } | null;
  const parsed = parseQuickPlan(body?.command ?? "");

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.message }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ownerUserId = process.env.JUGALVERSE_OWNER_USER_ID;

  if (!supabaseUrl || !secretKey || !ownerUserId) {
    return NextResponse.json(
      { error: "Supabase server credentials are not configured." },
      { status: 501 }
    );
  }

  const serverSupabase = createClient(supabaseUrl, secretKey);
  const { data, error } = await serverSupabase
    .from("plans")
    .insert({
      user_id: ownerUserId,
      title: parsed.title,
      date: parsed.date,
      kind: "plan",
      place: parsed.place,
      note: parsed.note
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ plan: data });
}
