import { NextRequest } from "next/server";
import { db, setSession, currentUser, jsonError } from "@/lib/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.adult !== true || body.rulesAccepted !== true) {
      return jsonError("Confirm that you are 18 or older and agree to the community rules.");
    }
    const supabase = db();
    const guestKey = `guest:${crypto.randomUUID()}`;
    const { data, error } = await supabase.from("student_accounts").insert({
      student_id_hash: guestKey,
      password_hash: `guest-no-password-${crypto.randomUUID()}`,
      department: "Guest",
      batch: "Guest",
      interests: [],
      verification_status: "approved",
      role: "student"
    }).select("id").single();
    if (error || !data) {
      console.error("Guest session creation failed:", error?.message);
      return jsonError("Could not start an anonymous session. Please try again.", 500);
    }
    await setSession(data.id, "student");
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not start chat.", 500);
  }
}
