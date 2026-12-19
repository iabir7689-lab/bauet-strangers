import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const sessionSecret = process.env.SESSION_SECRET!;
const idPepper = process.env.STUDENT_ID_PEPPER!;

export function db() {
  if (!url || !serviceKey) throw new Error("Supabase server environment is not configured.");
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
function secret() {
  if (!sessionSecret || sessionSecret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(sessionSecret);
}
export async function hashStudentId(id: string) {
  if (!idPepper || idPepper.length < 32) throw new Error("STUDENT_ID_PEPPER must be at least 32 characters.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(idPepper), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(id.trim().toUpperCase()));
  return Array.from(new Uint8Array(sig)).map(x=>x.toString(16).padStart(2,"0")).join("");
}
export async function setSession(userId:string, role:"student"|"admin") {
  const token = await new SignJWT({ role }).setProtectedHeader({alg:"HS256"}).setSubject(userId).setIssuedAt().setExpirationTime("7d").sign(secret());
  const jar = await cookies();
  jar.set("bauet_session", token, {httpOnly:true, secure:process.env.NODE_ENV==="production", sameSite:"lax", path:"/", maxAge:60*60*24*7});
}
export async function currentUser() {
  const jar=await cookies(); const token=jar.get("bauet_session")?.value;
  if(!token) return null;
  try {
    const {payload}=await jwtVerify(token,secret());
    if(!payload.sub || (payload.role!=="student" && payload.role!=="admin")) return null;
    return {id:payload.sub,role:payload.role as "student"|"admin"};
  } catch { return null; }
}
export async function clearSession() {
  const jar=await cookies(); jar.set("bauet_session","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
}
export function jsonError(message:string,status=400){return Response.json({error:message},{status});}
