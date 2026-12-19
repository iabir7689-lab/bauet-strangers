import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db, hashStudentId, setSession, jsonError } from "@/lib/server";

export async function POST(req:NextRequest){
 try{
  const body=await req.json();const studentId=String(body.studentId||"").trim();const password=String(body.password||"");
  if(studentId.length<5||studentId.length>40||!password)return jsonError("Enter your student ID and password.");
  const idHash=await hashStudentId(studentId);const supabase=db();
  const {data,error}=await supabase.from("student_accounts").select("id,password_hash,verification_status,role").eq("student_id_hash",idHash).maybeSingle();
  if(error) return jsonError("Login service is temporarily unavailable.",500);
  if(!data||!(await bcrypt.compare(password,data.password_hash)))return jsonError("Student ID or password is incorrect.",401);
  if(data.verification_status==="pending")return jsonError("Your account is waiting for administrator verification.",403);
  if(data.verification_status!=="approved")return jsonError("This account has not been approved.",403);
  const role=data.role==="admin"?"admin":"student";await setSession(data.id,role);
  return Response.json({ok:true,role});
 }catch(e){return jsonError(e instanceof Error?e.message:"Unexpected server error.",500);}
}
