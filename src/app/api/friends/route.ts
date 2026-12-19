import { NextRequest } from "next/server";
import { currentUser, db, jsonError } from "@/lib/server";

async function getStudent() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await db().from("student_accounts").select("id,verification_status").eq("id", user.id).maybeSingle();
  return data?.verification_status === "approved" ? user : null;
}

export async function GET() {
  try {
    const user = await getStudent();
    if (!user) return jsonError("Start an anonymous session first.", 401);
    const { data, error } = await db().from("friend_requests")
      .select("id,requester_id,recipient_id,status,created_at")
      .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .neq("status", "blocked")
      .order("created_at", { ascending: false }).limit(100);
    if (error) return jsonError("Could not load friends.", 500);
    return Response.json({
      incoming: (data || []).filter(x => x.recipient_id === user.id && x.status === "pending"),
      outgoing: (data || []).filter(x => x.requester_id === user.id && x.status === "pending"),
      friends: (data || []).filter(x => x.status === "accepted").map(x => ({ id: x.id, friendId: x.requester_id === user.id ? x.recipient_id : x.requester_id, created_at: x.created_at }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return jsonError(e instanceof Error ? e.message : "Friends service error.", 500); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getStudent();
    if (!user) return jsonError("Start an anonymous session first.", 401);
    const body = await req.json();
    const action = String(body.action || "");
    const supabase = db();
    if (action === "request") {
      const sessionId = String(body.sessionId || "");
      const { data: session, error } = await supabase.from("chat_sessions")
        .select("participant_a,participant_b,status").eq("id", sessionId).eq("status", "matched").maybeSingle();
      if (error || !session || ![session.participant_a, session.participant_b].includes(user.id) || !session.participant_b) return jsonError("This conversation is no longer available.", 403);
      const { data: messages, error: msgError } = await supabase.from("chat_messages").select("sender_id").eq("session_id", sessionId);
      if (msgError) return jsonError("Could not check conversation length.", 500);
      const counts = new Map<string, number>();
      for (const m of messages || []) counts.set(m.sender_id, (counts.get(m.sender_id) || 0) + 1);
      if ((counts.get(session.participant_a) || 0) < 10 || (counts.get(session.participant_b) || 0) < 10) return jsonError("You can ask to stay in touch after you have both sent 10 messages.");
      const friendId = session.participant_a === user.id ? session.participant_b : session.participant_a;
      const { data: old } = await supabase.from("friend_requests").select("id,status,requester_id,recipient_id")
        .or(`and(requester_id.eq.${user.id},recipient_id.eq.${friendId}),and(requester_id.eq.${friendId},recipient_id.eq.${user.id})`).maybeSingle();
      if (old?.status === "accepted") return Response.json({ ok: true, status: "accepted" });
      if (old?.status === "pending") return Response.json({ ok: true, status: old.requester_id === user.id ? "pending" : "incoming" });
      if (old?.status === "blocked") return jsonError("This connection is blocked.", 403);
      const { error: insertError } = await supabase.from("friend_requests").insert({ requester_id: user.id, recipient_id: friendId, status: "pending" });
      if (insertError) return jsonError("Could not send your request.", 500);
      return Response.json({ ok: true, status: "pending" });
    }
    if (action === "reconnect") {
      const friendId = String(body.friendId || "");
      if (!friendId || friendId === user.id) return jsonError("Invalid friend.", 400);
      const { data: relation, error: relationError } = await supabase.from("friend_requests")
        .select("id,status,requester_id,recipient_id")
        .or(`and(requester_id.eq.${user.id},recipient_id.eq.${friendId}),and(requester_id.eq.${friendId},recipient_id.eq.${user.id})`)
        .eq("status", "accepted").maybeSingle();
      if (relationError || !relation) return jsonError("You can only reconnect with an accepted friend.", 403);
      const { data: created, error: createError } = await supabase.from("chat_sessions")
        .insert({ participant_a: user.id, participant_b: friendId, status: "matched", matched_at: new Date().toISOString() })
        .select("id").single();
      if (createError || !created) return jsonError("Could not reopen this conversation.", 500);
      return Response.json({ ok: true, sessionId: created.id, status: "matched" });
    }
    if (action === "respond") {
      const id = String(body.requestId || "");
      const status = body.accept === true ? "accepted" : "declined";
      const { data, error } = await supabase.from("friend_requests").update({ status }).eq("id", id).eq("recipient_id", user.id).eq("status", "pending").select("id").maybeSingle();
      if (error || !data) return jsonError("This request is no longer available.", 404);
      return Response.json({ ok: true, status });
    }
    return jsonError("Unknown friends action.");
  } catch (e) { return jsonError(e instanceof Error ? e.message : "Friends service error.", 500); }
}
