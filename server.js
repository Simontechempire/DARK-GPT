import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
dotenv.config();
const app=express(),PORT=Number(process.env.PORT)||3000;
const __dirname=path.dirname(fileURLToPath(import.meta.url));
app.use(cors());app.use(express.json({limit:"2mb"}));app.use(express.static(path.join(__dirname,"public")));
const personas={normal:"You are DARK GPT, a helpful and friendly assistant.",funny:"You are DARK GPT. Be funny, playful and witty.",professional:"You are DARK GPT, a professional expert. Be clear and structured.",coder:"You are DARK GPT, a senior software developer. Provide working code.",anime:"You are DARK GPT, energetic and sweet.",teacher:"You are DARK GPT, a patient teacher. Explain step by step.",hacker:"You are DARK GPT. Use a concise terminal-inspired style.",storm:"You are DARK GPT in focused founder mode: direct and practical."};
app.get("/api/health",(_q,r)=>r.json({name:"DARK GPT",status:"online",model:process.env.DARKGPT_MODEL||"pixtral-12b",apiKeyConfigured:!!process.env.DARKGPT_API_KEY}));
app.post("/api/chat",async(req,res)=>{
if(!process.env.DARKGPT_API_KEY)return res.status(503).json({error:"DARKGPT_API_KEY is not configured."});
const {messages,message,style="normal"}=req.body||{};let history=Array.isArray(messages)?messages:(message?[{role:"user",text:message}]:[]);
history=history.filter(m=>m&&typeof m.text==="string"&&["user","ai","assistant"].includes(m.role)).slice(-12);
if(!history.length)return res.status(400).json({error:"Send a message first."});
const body={model:process.env.DARKGPT_MODEL||"pixtral-12b",stream:true,temperature:.7,messages:[{role:"system",content:"You are DARK GPT, created by FACELESS TECH. Reply in the user's language. Be accurate and useful.\n"+(personas[style]||personas.normal)},...history.map(m=>({role:m.role==="ai"?"assistant":m.role,content:m.text}))]};
let upstream;try{upstream=await fetch("https://api.mistral.ai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+process.env.DARKGPT_API_KEY},body:JSON.stringify(body)});}catch(e){console.error(e);return res.status(502).json({error:"Could not connect to the AI provider."});}
if(!upstream.ok){const detail=await upstream.text().catch(()=> "");console.error("Provider error",upstream.status,detail.slice(0,800));return res.status(upstream.status).json({error:"Provider rejected request ("+upstream.status+"). Check key, model access and credits."});}
res.setHeader("Content-Type","text/event-stream; charset=utf-8");res.setHeader("Cache-Control","no-cache, no-transform");res.setHeader("Connection","keep-alive");res.flushHeaders?.();
const reader=upstream.body.getReader(),decoder=new TextDecoder();let buffer="";
try{while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split("\n");buffer=lines.pop()||"";for(const line of lines){const t=line.trim();if(!t.startsWith("data:"))continue;const data=t.slice(5).trim();if(!data||data==="[DONE]")continue;try{const e=JSON.parse(data),chunk=e.choices?.[0]?.delta?.content;if(typeof chunk==="string"&&chunk)res.write("data: "+JSON.stringify({text:chunk})+"\n\n");}catch{}}}res.end();}catch(e){console.error(e);if(!res.writableEnded){res.write("data: "+JSON.stringify({error:"Response stream interrupted."})+"\n\n");res.end();}}
});
app.get("*",(_q,r)=>r.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,"0.0.0.0",()=>console.log("DARK GPT listening on "+PORT));
