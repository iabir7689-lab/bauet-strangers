"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const departments = ["ICE","CSE","EEE","CE","ME","BBA","English","Law"];
const batches = Array.from({length:25},(_,i)=>i+1).map(n=>{const s=["th","st","nd","rd"][n%10]||"th";const suffix=n%100>=11&&n%100<=13?"th":s;return n+suffix+" Batch";});

export default function RegisterPage(){
  const [form,setForm]=useState({studentId:"",department:"ICE",batch:"",password:"",interests:""});
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");setError(false);
    try{const res=await fetch("/api/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,interests:form.interests.split(",").map(x=>x.trim()).filter(Boolean)})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Registration failed.");
      setMessage("Registration submitted successfully. Your student ID will be reviewed by an administrator. You can log in after approval.");
    }catch(err){setError(true);setMessage(err instanceof Error?err.message:"Something went wrong.");}finally{setBusy(false);}
  }
  const field={width:"100%",padding:"13px 14px",border:"1px solid #30394a",borderRadius:12,background:"#101722",color:"#f5f7fb",fontSize:15,boxSizing:"border-box" as const};
  return <main className="shell" style={{minHeight:"100vh",padding:"24px 18px"}}>
    <nav className="nav"><Link className="brand" href="/"><span className="brandMark">B</span> BAUET <b>STRANGERS</b></Link><Link className="navLink" href="/login">Log in</Link></nav>
    <section style={{maxWidth:520,margin:"48px auto",padding:26,border:"1px solid #273244",borderRadius:22,background:"#111a27"}}>
      <div className="eyebrow">BAUET STUDENT ACCESS</div><h1 style={{fontSize:34,margin:"12px 0"}}>Create your account</h1>
      <p style={{color:"#aab5c5",lineHeight:1.6}}>Register with your student ID. Your account stays pending until an administrator verifies it.</p>
      <form onSubmit={submit} style={{display:"grid",gap:15,marginTop:24}}>
        <label>Student ID<input required minLength={5} maxLength={40} autoComplete="username" value={form.studentId} onChange={e=>setForm({...form,studentId:e.target.value})} placeholder="Enter your BAUET student ID" style={{...field,display:"block",marginTop:7}}/></label>
        <label>Department<select value={form.department} onChange={e=>setForm({...form,department:e.target.value})} style={{...field,display:"block",marginTop:7}}>{departments.map(d=><option key={d}>{d}</option>)}</select></label>
        <label>Admission batch<select required value={form.batch} onChange={e=>setForm({...form,batch:e.target.value})} style={{...field,display:"block",marginTop:7}}><option value="">Select your batch</option>{batches.map(b=><option key={b}>{b}</option>)}</select></label>
        <label>Password (at least 10 characters)<input required minLength={10} type="password" autoComplete="new-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Create a strong password" style={{...field,display:"block",marginTop:7}}/></label>
        <label>Interests <span style={{color:"#8290a3"}}>(optional, comma separated)</span><input value={form.interests} onChange={e=>setForm({...form,interests:e.target.value})} placeholder="Music, coding, movies" style={{...field,display:"block",marginTop:7}}/></label>
        <button disabled={busy} className="primary" style={{border:0,justifyContent:"center",cursor:"pointer",opacity:busy?.65:1}}>{busy?"Submitting…":"Submit registration →"}</button>
        {message&&<p role="status" style={{color:error?"#ff9b9b":"#9ce6bc",lineHeight:1.6}}>{message}</p>}
      </form>
      <p style={{color:"#aab5c5",marginTop:20}}>Already registered? <Link href="/login" style={{color:"#d9c18b"}}>Log in</Link></p>
    </section>
  </main>;
}
