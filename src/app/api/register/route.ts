import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db, hashStudentId, jsonError } from "@/lib/server";

const departments=["ICE","CSE","EEE","CE","ME","BBA","English","Law"];
export async function POST(req:NextRequest){
  try{
    const body=await req.json();
    const studentId=String(body.studentId||"").trim();
    const department=String(body.department||"");
    const batch=String(body.batch||"");
    const password=String(body.password||"");
    const interests=Array.isArray(body.interests)?body.interests.map(String).slice(0,12):[];
    if(studentId.length<5||studentId.length>40) return jsonError("Enter a valid student ID.");
    if(!departments.includes(department)) return jsonError("Choose a valid department.");
    if(!/^\d{1,2}(st|nd|rd|th) Batch$/.test(batch)) return jsonError("Choose a valid batch.");
    if(password.length<10) return jsonError("Password must be at least 10 characters.");
    const studentIdHash=await hashStudentId(studentId);
    const passwordHash=await bcrypt.hash(password,12);
    const supabase=db();
    const {data:existing}=await supabase.from("student_accounts").select("id").eq("student_id_hash",studentIdHash).maybeSingle();
    if(existing) return jsonError("This student ID has already been registered.",409);
    const {data,error}=await supabase.from("student_accounts").insert({
      student_id_hash:studentIdHash,password_hash:passwordHash,department,batch,interests,verification_status:"pending"
    }).select("id").single();
    if(error){ console.error("BAUET registration insert failed:", {code:error.code,message:error.message,details:error.details,hint:error.hint}); return jsonError(`Database error (${error.code||"unknown"}): ${error.message}`,500); }
    return Response.json({ok:true,requestId:data.id,message:"Registration submitted. An administrator must verify your student status."},{status:201});
  }catch(e){return jsonError(e instanceof Error?e.message:"Unexpected server error.",500);}
}