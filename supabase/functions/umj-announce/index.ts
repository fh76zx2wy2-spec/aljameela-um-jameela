// One-off announcement to enabled devices. Same secret as the weekly push.
// The payload also follows Declarative Web Push, so iOS 18.4+ opens `navigate` even if an old page is still in memory.
import { createClient } from 'npm:@supabase/supabase-js@2.81.1';
import webpush from 'npm:web-push@3.6.7';
const {SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, UMJ_CRON_SECRET, UMJ_VAPID_SUBJECT, UMJ_VAPID_PUBLIC_KEY, UMJ_VAPID_PRIVATE_KEY}=Deno.env.toObject();
const APP='https://fh76zx2wy2-spec.github.io/aljameela-um-jameela/';
Deno.serve(async(req)=>{
 if(req.method!=='POST')return new Response('POST only',{status:405});
 if(!UMJ_CRON_SECRET||req.headers.get('x-cron-secret')!==UMJ_CRON_SECRET)return new Response('Forbidden',{status:403});
 const input=await req.json().catch(()=>({}));
 const title=String(input.title||'').slice(0,100),body=String(input.body||'').slice(0,200),welcome=String(input.welcome||'').replace(/[^\w.-]/g,'').slice(0,20);
 if(!title||!body)return new Response('title and body required',{status:400});
 webpush.setVapidDetails(UMJ_VAPID_SUBJECT, UMJ_VAPID_PUBLIC_KEY, UMJ_VAPID_PRIVATE_KEY);
 const db=createClient(SUPABASE_URL!,SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
 const {data:rows,error}=await db.from('umj_push_subscriptions').select('id,endpoint,p256dh,auth_key').eq('enabled',true).limit(100);
 if(error)return new Response('Database query failed',{status:500});
 const navigate=APP+(welcome?'?welcome='+welcome:'');
 const message=JSON.stringify({web_push:8030,notification:{title,body,lang:'ar',dir:'rtl',navigate,tag:'umj-update',icon:APP+'icon-192.png'},title,body,welcome});
 let sent=0,failures=0;
 for(const r of rows||[]){
   try{await webpush.sendNotification({endpoint:r.endpoint,keys:{p256dh:r.p256dh,auth:r.auth_key}},message,{TTL:86400,urgency:'high'});sent++}
   catch(e){console.error('Delivery failed',(e as any)?.statusCode||0);failures++}
 }
 return Response.json({sent,failures});
});
