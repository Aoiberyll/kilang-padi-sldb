const repo='Aoiberyll/kilang-padi-sldb', web='https://github.com/'+repo;
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const year=Number(today.slice(0,4)), month=today.slice(0,7);
const months='Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember'.split(' ');
const grades=['Premium','Hancur','Perang'], zero=()=>Array(8).fill(0);
const fmt=n=>Number(n.toFixed(3)).toLocaleString('ms-MY',{maximumFractionDigits:3});
const pad=n=>String(n).padStart(2,'0');
const rows=new Map(); let ready=false; let version=null; let changes={}; let access=""; const api="https://api.github.com/repos/"+repo+"/contents/rekod.json";
const links='<a class="btn h" href="#harian">Harian</a> <a class="btn b" href="#bulanan">Bulanan</a> <a class="btn t" href="#tahunan">Tahunan</a>';
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='2024-01-01'&&d<=today&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const end=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
const cutoff=m=>end(m)>today?today:end(m);
function advance(stock,r){stock[0]+=r[0]-r[1];grades.forEach((_,i)=>stock[i+1]+=r[i+2]-r[i+5]);}
function opening(d){const s=[0,0,0,0];for(const [k,r] of rows)if(k<d)advance(s,r);return s;}
async function load(){
 try{const records=new Map();for(let page=1;;page++){
 const res=await fetch('https://api.github.com/repos/'+repo+'/issues?state=all&sort=created&direction=desc&per_page=100&page='+page,{cache:'no-store'});
 if(!res.ok)throw Error();const items=await res.json();
 for(const item of items){if(item.pull_request||item.user.login.toLowerCase()!=='aoiberyll'||!item.title.startsWith('Rekod kilang '))continue;
 const d=item.title.slice('Rekod kilang '.length);if(!validDate(d))continue;
 try{const payload=JSON.parse(item.body);const r=Array.isArray(payload)?payload:payload?.values;if(Array.isArray(r)&&r.length===8&&r.every(x=>Number.isFinite(x)&&x>=0)){if(!records.has(d))records.set(d,r);if(validDate(payload?.from)&&payload.from!==d&&!records.has(payload.from))records.set(payload.from,null);}}catch{}}
 if(items.length<100)break;}
 const file=await fetch(api,{cache:"no-store"});if(file.ok){const data=await file.json();changes=JSON.parse(atob(data.content));version=data.sha;for(const [date,values] of Object.entries(changes))records.set(date,values);}else if(file.status!==404)throw Error(); rows.clear();for(const entry of records)if(entry[1])rows.set(...entry);ready=true;state.textContent='';render();
 }catch{state.innerHTML='Rekod GitHub gagal dimuatkan. <button onclick="load()">Cuba lagi</button>';}}
function dateInput(d,route){return '<input aria-label="Tarikh" type="date" min="2024-01-01" max="'+today+'" value="'+d+'" onchange="if(this.validity.valid && this.value)location.hash=\''+route+'/\'+this.value">';}
function daily(d){let body='',s=opening(d.slice(0,8)+'01');for(let day=1;day<=+d.slice(8);day++){
 const key=d.slice(0,8)+pad(day),r=rows.get(key);const cells=[day,fmt(s[0]),...(r?r.slice(0,5).map(fmt):Array(5).fill('—')),...s.slice(1).map(fmt)];
 body+='<tr>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>';if(r)advance(s,r);}
 return '<h1>Rekod Harian</h1>'+dateInput(d,'harian')+' <span>1–'+Number(d.slice(8))+' '+months[+d.slice(5,7)-1]+' '+d.slice(0,4)+'</span><p>Berat dalam kg · Stok awal dibawa dari hari sebelumnya.</p><div class="scroll"><table><thead><tr>'+['Tarikh','Stok awal padi','Padi masuk','Padi kisar'].map(x=>'<th rowspan="2">'+x+'</th>').join('')+'<th colspan="3">Hasil kisar</th><th colspan="3">Stok awal beras</th></tr><tr>'+grades.concat(grades).map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div><small>— Belum ada catatan harian.</small>';}
function card(url,title,note=''){return '<a class="card" href="#'+url+'"><strong>'+title+'</strong><small>'+note+'</small></a>';}
function total(start,stop,metric){let n=0;for(const [d,r] of rows)if(d>=start&&d<=stop)n+=metric==='beras'?r[2]+r[3]+r[4]:r[0];return n;}
function bar(label,n,max,gold=false){return '<p>'+label+' · <b>'+fmt(n)+' kg</b></p><div class="bar '+(gold?'gold':'')+'" style="width:'+((max?n/max:0)*100)+'%"></div>';}
function monthlyGraph(m,metric){const prev=new Date(Date.UTC(+m.slice(0,4),+m.slice(5)-2,1)).toISOString().slice(0,7);
 const stop=cutoff(m),last=m===month?[end(prev),prev+'-'+stop.slice(8)].sort()[0]:end(prev);
 const a=total(m+'-01',stop,metric),b=total(prev+'-01',last,metric),max=Math.max(a,b);
 const has=(start,finish)=>[...rows.keys()].some(d=>d>=start&&d<=finish);
 const note=!has(m+'-01',stop)||!has(prev+'-01',last)?'Rekod perbandingan belum lengkap':a===b?'Tiada perubahan berbanding bulan lalu':b?fmt(Math.abs(a-b)*100/b)+'% lebih '+(a>b?'tinggi':'rendah')+' berbanding bulan lalu':'Jumlah bulan lalu ialah 0 kg';
 return '<h1>Graf Bulanan</h1><input aria-label="Bulan" type="month" min="2024-01" max="'+month+'" value="'+m+'" onchange="if(this.validity.valid&&this.value)location.hash=\'grafbulan/\'+this.value"><nav>'+card('grafbulan/'+m+'/padi','Padi masuk')+card('grafbulan/'+m+'/beras','Hasil beras')+'</nav><h2>'+(metric==='beras'?'Hasil beras':'Padi masuk')+'</h2><p>'+note+'</p>'+bar(m+'-01 hingga '+stop,a,max)+bar(prev+'-01 hingga '+last,b,max,true);}
function editor(d){const r=rows.get(d)||zero(),labels=['Padi masuk','Padi kisar',...grades.map(g=>'Hasil '+g),...grades.map(g=>'Keluar '+g)];
 return '<button id="logout">Log keluar</button><h1>Catatan kilang</h1><p>Aoiberyll · Rekod harian kilang</p>'+dateInput(d,'admin')+editList(d)+'<form id="entry">'+['Padi (kg)','Hasil kisar (kg)','Beras keluar (kg)'].map((title,j)=>'<fieldset><legend>'+title+'</legend>'+labels.map((label,i)=>(j===0?i<2:j===1?i>=2&&i<5:i>=5)?'<label>'+label+'<input required type="number" min="0" step=".001" name="v'+i+'" value="'+r[i]+'"></label>':'').join('')+'</fieldset>').join('')+'<p id="error" role="alert"></p><button class="save">Simpan rekod</button></form><p>Perubahan dikira semula selepas rekod disimpan.</p>';}
function render(){let [p,arg,metric]=location.hash.slice(1).split('/');p=p||'utama';const d=validDate(arg||'')?arg:today,y=Number(arg)>=2024&&Number(arg)<=year?Number(arg):year;
 let content='';nav.innerHTML=p==='utama'?'':links;
 if(p==='utama')content='<div class="hero"><img class="grain" src="butir.jpg" alt=""><section><h1>Kilang Padi SLDB</h1><p>Rekod Keluar Masuk Padi dan Beras</p><nav>'+links+'</nav></section><img class="photo" src="tangkai.jpg" alt="Tangkai padi matang"></div>';
 else if(p==='tahunan'||p==='graftahun'){const years=Array.from({length:year-2023},(_,i)=>2024+i);content='<h1>Rekod Tahunan</h1>'+card(p==='tahunan'?'graftahun':'tahunan',p==='tahunan'?'Lihat graf':'Lihat rekod');
 if(p==='tahunan')content+='<div class="grid">'+years.map(v=>card('bulanan/'+v,v,v===year?'Tahun belum berakhir':'Lihat bulan')).join('')+'</div>';
 else if(ready){const totals=years.map(v=>['padi','beras'].map(k=>total(v+'-01-01',v+'-12-31',k)));const max=Math.max(...totals.flat());content+=years.map((v,i)=>'<section><h2>'+v+(v===year?' · Tahun belum berakhir':'')+'</h2>'+bar('Padi masuk',totals[i][0],max)+bar('Hasil beras',totals[i][1],max,true)+'</section>').join('');}}
 else if(p==='bulanan'){content='<h1>Rekod Bulanan '+y+'</h1>'+card('grafbulan/'+(y===year?month:y+'-12'),'Lihat graf')+'<div class="grid">'+months.map((name,i)=>{const m=y+'-'+pad(i+1);return m>month?'<span class="card">'+name+'<small>Belum bermula</small></span>':card('harian/'+cutoff(m),name,m===month?'Bulan semasa':'');}).join('')+'</div>';}
 else if(ready&&p==='harian')content=daily(d);
 else if(ready&&p==='grafbulan')content=monthlyGraph(/^\d{4}-(0[1-9]|1[0-2])$/.test(arg)&&arg>='2024-01'&&arg<=month?arg:month,metric);
 else if(p==='admin' && !unlocked)content=loginPage();
 else if(ready&&p==='admin')content=editor(d);
 view.innerHTML=(p==='utama'?'':'<nav class="crumb"><button id="back">Kembali</button></nav>')+content;
 if(document.querySelector('#back'))back.onclick=()=>{if(history.state?.internal)history.back();else location.hash='utama';};
 bindAdmin();
 const f=document.querySelector('#entry');if(f)f.onsubmit=async e=>{e.preventDefault();const r=zero().map((_,i)=>Number(f.elements['v'+i].value));if(!unlocked)return;const candidate=new Map(rows);const target=document.querySelector('#dest')?.value||d;if(!validDate(target)||(target!==d&&rows.has(target))){document.querySelector('#error').textContent='Pilih tarikh sah yang belum mempunyai rekod.';return;}candidate.delete(d);candidate.set(target,r);const stock=[0,0,0,0];for(const key of [...candidate.keys()].sort()){advance(stock,candidate.get(key));if(stock.some(n=>n<-.00001)){document.querySelector('#error').textContent='Baki stok menjadi negatif pada '+key+'. Semak jumlah atau rekod sebelumnya.';return;}}
 const submit=f.querySelector('button.save'); submit.disabled=true;
 try{const result=await fetch(worker+'/save',{method:'POST',headers:{Authorization:access,'Content-Type':'application/json'},body:JSON.stringify({from:d,date:target,values:r,sha:version})});
 if(!result.ok)throw Error(result.status===409||result.status===422?'Rekod telah berubah. Muat semula sebelum menyunting.':'Simpanan gagal. Semak akses GitHub dan sambungan.');
 await load();location.hash='harian/'+target;
 }catch(err){document.querySelector('#error').textContent=err.message;}finally{submit.disabled=false;};};}

let unlocked=false;
function loginPage(){return '<h1>Log masuk</h1><form id="login"><label>Nama pengguna<input name="username" required autocomplete="username"></label><label>Kata laluan<input name="password" type="password" required autocomplete="current-password"></label><button class="save">Log masuk</button><p role="alert" id="warn"></p></form>';}
function editList(d){
 const dates=[...rows.keys()].sort().reverse();
 return '<p><label>Sunting rekod terdahulu<select id="choose"><option value="">Pilih tarikh rekod</option>'+dates.map(date=>'<option value="'+date+'">'+date.split('-').reverse().join('/')+'</option>').join('')+'</select></label></p>'+(rows.has(d)?'<p>Menyunting rekod sedia ada. Ubah nilai yang perlu sahaja.</p><label>Tarikh rekod selepas pembetulan<input type="date" id="dest" min="2024-01-01" max="'+today+'" value="'+d+'"></label>':'<p>Catatan baharu</p>');
}
const worker='https://kilang-padi-sldb.kuroyasha04.workers.dev';
function bindAdmin(){
 const login=document.querySelector('#login');
 if(login)login.onsubmit=async e=>{
 e.preventDefault();
 try{
 const bytes=new TextEncoder().encode(login.username.value+':'+login.password.value);
 const credential='Basic '+btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
 const res=await fetch(worker+'/login',{method:'POST',headers:{Authorization:credential}});
 if(!res.ok)throw Error(res.status===401?'Nama pengguna atau kata laluan salah.':'Log masuk pelayan belum tersedia.');
 if((await res.json()).ok!==true)throw Error('Log masuk pelayan belum tersedia.');access=credential;unlocked=true;render();
 }catch(err){document.querySelector('#warn').textContent=err.message;}
 };
 const logout=document.querySelector('#logout');if(logout)logout.onclick=()=>{access='';unlocked=false;render();};
 const choose=document.querySelector('#choose');if(choose)choose.onchange=()=>{if(choose.value)location.hash='admin/'+choose.value;};
}

window.addEventListener('hashchange',e=>{if(!history.state)history.replaceState({internal:true},'');render();});
state.textContent='Memuatkan rekod GitHub…';render();load();



