import { clearSession } from "@/lib/server";
export async function POST(){await clearSession();return Response.json({ok:true});}
