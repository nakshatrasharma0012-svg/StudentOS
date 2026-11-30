import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import { randomBytes,createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
const app=express(),PORT=Number(process.env.PORT||3000),DATA_DIR=process.env.DATA_DIR||"./data";
fs.mkdirSync(DATA_DIR,{recursive:true});
const db=new DatabaseSync(path.join(DATA_DIR,"studentos.sqlite"));
db.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS workspace(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,payload TEXT NOT NULL DEFAULT '{}',updated_at TEXT NOT NULL);`);
app.use(express.json({limit:"1mb"}));app.use(cookieParser());
const COOKIE="studentos_session",COOKIE_OPTIONS={httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:14*24*60*60*1000};
const hash=t=>createHash("sha256").update(t).digest("hex");
const clean=u=>({userId:u.id,name:u.name,email:u.email});
function issue(res,id){const token=randomBytes(32).toString("base64url");db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(hash(token),id,Date.now()+14*86400000);res.cookie(COOKIE,token,COOKIE_OPTIONS);}
function requireUser(req,res,next){const token=req.cookies?.[COOKIE];if(!token)return res.status(401).json({error:"Please sign in."});const row=db.prepare("SELECT users.id,users.name,users.email,sessions.token_hash FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>?").get(hash(token),Date.now());if(!row){res.clearCookie(COOKIE,{...COOKIE_OPTIONS,maxAge:undefined});return res.status(401).json({error:"Your session expired. Please sign in again."});}req.user=clean(row);next();}
const rate=new Map();function throttle(req,res,next){const now=Date.now(),key=req.ip;let x=rate.get(key)||{n:0,t:now};if(now-x.t>600000)x={n:0,t:now};x.n++;rate.set(key,x);if(x.n>30)return res.status(429).json({error:"Too many attempts. Wait a few minutes."});next();}
app.get("/api/health",(req,res)=>res.json({ok:true,service:"StudentOS",version:"2.1.2"}));
app.post("/api/auth/register",throttle,async(req,res)=>{const email=String(req.body?.email||"").trim().toLowerCase(),name=String(req.body?.name||"").trim().slice(0,60),password=String(req.body?.password||"");const at=email.indexOf("@");if(at<=0||email.lastIndexOf(".")<=at+1||email.endsWith(".")||email.includes(" "))return res.status(400).json({error:"Enter a valid email address."});if(name.length<2)return res.status(400).json({error:"Enter your name (at least 2 characters)."});if(password.length<8)return res.status(400).json({error:"Use a password with at least 8 characters."});if(db.prepare("SELECT id FROM users WHERE email=?").get(email))return res.status(409).json({error:"An account with this email already exists. Sign in instead."});const id=randomBytes(16).toString("hex"),passwordHash=await bcrypt.hash(password,12);db.prepare("INSERT INTO users(id,email,name,password_hash,created_at) VALUES(?,?,?,?,?)").run(id,email,name,passwordHash,new Date().toISOString());issue(res,id);res.status(201).json({user:{userId:id,name,email}});});
app.post("/api/auth/login",throttle,async(req,res)=>{const email=String(req.body?.email||"").trim().toLowerCase(),password=String(req.body?.password||""),u=db.prepare("SELECT * FROM users WHERE email=?").get(email);if(!u||!(await bcrypt.compare(password,u.password_hash)))return res.status(401).json({error:"Email or password is incorrect."});issue(res,u.id);res.json({user:clean(u)});});
app.get("/api/auth/me",requireUser,(req,res)=>res.json({user:req.user}));
app.post("/api/auth/logout",(req,res)=>{const token=req.cookies?.[COOKIE];if(token)db.prepare("DELETE FROM sessions WHERE token_hash=?").run(hash(token));res.clearCookie(COOKIE,{...COOKIE_OPTIONS,maxAge:undefined});res.json({ok:true});});
app.get("/api/workspace",requireUser,(req,res)=>{const row=db.prepare("SELECT payload FROM workspace WHERE user_id=?").get(req.user.userId);res.json({workspace:row?JSON.parse(row.payload):{}});});
app.put("/api/workspace",requireUser,(req,res)=>{const payload=JSON.stringify(req.body?.workspace??{});if(payload.length>900000)return res.status(413).json({error:"Workspace is too large."});db.prepare("INSERT INTO workspace(user_id,payload,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at").run(req.user.userId,payload,new Date().toISOString());res.json({ok:true});});
app.post("/api/study-assistant",requireUser,(req,res)=>res.status(503).json({error:"Study Buddy AI is not connected yet. Add an AI provider key in Embarko App Setup to enable it."}));
app.post("/api/exam-readiness",requireUser,(req,res)=>res.status(503).json({error:"AI Exam Readiness is not connected yet. Add an AI provider key in Embarko App Setup to enable it."}));
const dist=path.resolve("dist");app.use(express.static(dist));app.get("*",(req,res)=>res.sendFile(path.join(dist,"index.html")));
app.listen(PORT,"0.0.0.0",()=>console.log("StudentOS listening on "+PORT));
