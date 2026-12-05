const origin = 'https://aoiberyll.github.io';
const ledger = 'https://api.github.com/repos/Aoiberyll/kilang-padi-sldb/contents/rekod.json';
const headers = {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store','Content-Type':'application/json'};
const reply = (status,data={}) => new Response(JSON.stringify(data),{status,headers});
function allowedDate(date){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kuala_Lumpur'}).format(new Date());
 return typeof date==='string' && /^\d{4}-\d\d-\d\d$/.test(date) && date>='2024-01-01' && date<=today && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date;
}
export default {async fetch(request,env){
 if(request.headers.get('Origin')!==origin)return reply(403);
 if(request.method==='OPTIONS')return new Response(null,{headers});
 if(request.method!=='POST')return reply(405);
 if(!env.ADMIN_PASSWORD||!env.GITHUB_TOKEN)return reply(503);
 const expected='Basic '+btoa(Array.from(new TextEncoder().encode('Aoiberyll:'+env.ADMIN_PASSWORD),x=>String.fromCharCode(x)).join(''));
 if(request.headers.get('Authorization')!==expected)return reply(401);
 const path=new URL(request.url).pathname;
 if(path==='/login')return reply(200,{ok:true});
 if(path!=='/save')return reply(404);
 let row;try{row=await request.json()}catch{return reply(400)}
 if(!row||!allowedDate(row.date)||!allowedDate(row.from)||!Array.isArray(row.values)||row.values.length!==8||!row.values.every(v=>Number.isFinite(v)&&v>=0))return reply(400);
 const auth={Authorization:'Bearer '+env.GITHUB_TOKEN,'Content-Type':'application/json','User-Agent':'KilangPadi'};
 const res=await fetch(ledger,{headers:auth,cache:'no-store'});
 if(!res.ok&&res.status!==404)return reply(502);
 const old=res.ok?await res.json():null;
 if((old?.sha??null)!==row.sha)return reply(409);
 const records=old?JSON.parse(atob(old.content)):{};
 if(row.from!==row.date){if(records[row.date])return reply(409);records[row.from]=null;}
 records[row.date]=row.values;
 const saved=await fetch(ledger,{method:'PUT',headers:auth,body:JSON.stringify({message:'Kemas kini rekod '+row.date,content:btoa(JSON.stringify(records)),...(old?{sha:old.sha}:{})})});
 return reply(saved.ok?200:[409,422].includes(saved.status)?409:502,{ok:saved.ok});
}};
