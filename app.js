(function(){
const $=id=>document.getElementById(id);let conversations=[],activeId=null,activeTurn=0,filter="all",tab="timeline";
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(v,full=true)=>{if(!v)return"时间未知";const d=new Date(v);return isNaN(d)?"时间未知":full?d.toLocaleString("zh-CN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}):d.toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"});};
function toast(s){const t=$("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
function current(){return conversations.find(c=>c.id===activeId);}
function searchText(c){return[c.title,...c.turns.flatMap(t=>[t.question,t.answer])].join(" ").toLowerCase();}
function list(){const q=$("searchInput").value.trim().toLowerCase(),arr=conversations.filter(c=>(filter!=="starred"||c.starred)&&(!q||searchText(c).includes(q))).sort((a,b)=>new Date(b.updated)-new Date(a.updated));$("conversationCount").textContent=conversations.length+" 个会话";$("conversationList").innerHTML=arr.length?arr.map(c=>`<div class="conversation-item ${c.id===activeId?"active":""}" data-id="${esc(c.id)}"><strong>${esc(c.title)}</strong><small>${fmt(c.updated)} · ${c.turns.length} 个问题 ${c.starred?"· ★":""}</small></div>`).join(""):`<div class="empty-side"><strong>没有找到匹配的对话</strong><p>尝试其他关键词或切换筛选条件。</p></div>`;document.querySelectorAll(".conversation-item").forEach(e=>e.onclick=()=>select(e.dataset.id));}
function select(id){activeId=id;activeTurn=0;list();view();}
function view(){const c=current();if(!c){$("welcome").classList.remove("hidden");$("conversationView").classList.add("hidden");return;}$("welcome").classList.add("hidden");$("conversationView").classList.remove("hidden");$("conversationTitle").textContent=c.title;$("conversationDate").textContent="创建于 "+fmt(c.created);$("conversationMeta").textContent=fmt(c.created)+" · "+c.turns.length+" 个时间轴条目"+(c.partial?" · 分享片段（非完整历史）":"");$("questionCount").textContent=c.turns.length+" 个问题";$("starConversation").textContent=c.starred?"★":"☆";$("starConversation").classList.toggle("on",!!c.starred);timeline();full();setTab(tab);}
function timeline(){const c=current();$("questionTimeline").innerHTML=c.turns.map((t,i)=>`<div class="question-card ${i===activeTurn?"selected":""}" data-i="${i}"><time>${fmt(t.time,false)}</time><strong>${esc(t.question)}</strong><div class="q-index">问题 ${i+1} / ${c.turns.length}</div></div>`).join("");document.querySelectorAll(".question-card").forEach(e=>e.onclick=()=>{activeTurn=+e.dataset.i;timeline();});const t=c.turns[activeTurn];if(t)$("answerDetail").innerHTML=`<div class="detail-time">${fmt(t.time)} · 问题 ${activeTurn+1}</div><h2 class="detail-question">${esc(t.question)}</h2><div class="summary-box"><label>回答摘要 · 本地提炼</label><p>${esc(t.summary)}</p></div><div class="answer-label">CHATGPT 回答</div><div class="answer-body">${esc(t.answer||"导出文件中没有找到对应的助手回答。")}</div>`;}
function full(){const c=current();$("fullChatPane").innerHTML=c.turns.map((t,i)=>`<section class="chat-turn user"><div class="role">YOU · 问题 ${i+1}</div><time>${fmt(t.time)}</time><h3>${esc(t.question)}</h3></section><section class="chat-turn assistant"><div class="role">CHATGPT</div><p>${esc(t.answer||"无文本回答")}</p></section>`).join("");}
function setTab(v){tab=v;$("timelinePane").classList.toggle("hidden",v!=="timeline");$("fullChatPane").classList.toggle("hidden",v!=="all");document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===v));}
async function importFile(file){try{const parsed=TimelineParser.parseExport(JSON.parse(await file.text()));if(!parsed.length){toast("文件中没有找到可显示的用户问题。");return;}const old=new Map(conversations.map(c=>[c.id,c]));parsed.forEach(c=>{if(old.has(c.id))c.starred=!!old.get(c.id).starred;});await TimelineDB.putMany(parsed);conversations=await TimelineDB.all();if(!activeId||!conversations.some(c=>c.id===activeId))activeId=parsed[0].id;list();view();toast("成功导入 "+parsed.length+" 个会话。");}catch(e){console.error(e);toast("导入失败："+e.message);}$("fileInput").value="";}
function download(){const b=new Blob([JSON.stringify(conversations,null,2)],{type:"application/json"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download="timeline-companion-backup.json";a.click();URL.revokeObjectURL(u);}
async function init(){conversations=await TimelineDB.all();list();if(conversations.length){activeId=conversations[0].id;view();}$("fileInput").onchange=e=>e.target.files[0]&&importFile(e.target.files[0]);$("searchInput").oninput=list;document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));list();});document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>setTab(b.dataset.tab));$("starConversation").onclick=async()=>{const c=current();if(c){c.starred=!c.starred;await TimelineDB.put(c);view();list();}};$("backupBtn").onclick=download;if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(console.warn);}
init().catch(e=>{console.error(e);toast("数据库初始化失败，请使用 Safari 打开。")});
})();

/* Cloudflare Worker based public-share importer. Conversation text is fetched by the user's Worker and stored in IndexedDB. */
(function(){
 const $=id=>document.getElementById(id); if(!$('openLinkImport')) return;
 const modal=$('linkModal'),status=$('linkImportStatus');
 const CONFIG_KEY='timeline-companion-worker-config-v1';
 let saved={}; try{saved=JSON.parse(localStorage.getItem(CONFIG_KEY)||'{}')}catch{}
 $('workerUrlInput').value=saved.url||''; $('workerTokenInput').value=saved.token||'';
 function setStatus(s,kind){status.textContent=s||'';status.className='import-status'+(kind?' '+kind:'');}
 function open(){modal.classList.remove('hidden');setStatus('');}
 function close(){modal.classList.add('hidden');}
 $('openLinkImport').onclick=open; $('closeLinkImport').onclick=close; $('cancelLinkImport').onclick=close;
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 function validateShareUrl(raw){
   let u;try{u=new URL(raw.trim())}catch{throw Error('请输入有效的 ChatGPT 分享链接。')}
   if(u.protocol!=='https:'||!['chatgpt.com','www.chatgpt.com','chat.openai.com'].includes(u.hostname.toLowerCase()))throw Error('仅支持 ChatGPT 官方 HTTPS 分享域名。');
   let m=u.pathname.match(/^\/share\/([A-Za-z0-9_-]+)\/?$/),kind='conversation';
   if(!m){m=u.pathname.match(/^\/s\/(t_[A-Za-z0-9_-]+)\/?$/);kind='shared-post';}
   if(!m)throw Error('目前仅支持 /share/... 和 /s/t_... 两种链接；私人 /c/ 会话地址不支持。');
   return {url:'https://chatgpt.com'+u.pathname.replace(/\/$/,''),kind};
 }
 function summarize(text){const t=String(text||'').replace(/\s+/g,' ').trim();if(!t)return '暂无可提取的文字摘要。';const a=t.split(/(?<=[。！？.!?])\s+/).filter(Boolean).slice(0,2).join(' ')||t.slice(0,160);return a.length>220?a.slice(0,217)+'…':a;}
 function toTurns(messages){
   const clean=messages.filter(m=>['user','assistant'].includes(String(m.role).toLowerCase())&&String(m.content||'').trim());
   const turns=[];let pending=null;
   for(const m of clean){const role=String(m.role).toLowerCase(),content=String(m.content).trim(),time=m.createdAt?new Date(m.createdAt* (typeof m.createdAt==='number'&&m.createdAt<1e12?1000:1)).toISOString():null;
     if(role==='user'){if(pending)turns.push(pending);pending={question:content,answer:'',time,summary:'等待助手回答。'};}
     else if(pending){pending.answer+=(pending.answer?'\n\n':'')+content;pending.summary=summarize(pending.answer);}
     else {turns.push({question:'（此分享内容仅包含助手回答，未提供对应问题）',answer:content,time,summary:summarize(content)});}
   }
   if(pending)turns.push(pending);
   return turns.map((t,i)=>({...t,id:'share-turn-'+i,order:i}));
 }
 async function importShare(){
   const btn=$('submitLinkImport');
   try{
     const parsed=validateShareUrl($('shareUrlInput').value),workerRaw=$('workerUrlInput').value.trim(),token=$('workerTokenInput').value.trim();
     let worker;try{worker=new URL(workerRaw)}catch{throw Error('请填写有效的 Cloudflare Worker 地址。')}
     if(worker.protocol!=='https:'||!worker.hostname.endsWith('.workers.dev')&&!worker.hostname.includes('.workers.dev'))throw Error('Worker 地址应为 HTTPS 的 workers.dev 地址。');
     if(!token)throw Error('请填写 Worker 访问令牌。');
     localStorage.setItem(CONFIG_KEY,JSON.stringify({url:worker.origin+worker.pathname.replace(/\/$/,''),token}));
     btn.disabled=true;btn.textContent='正在获取分享内容…';setStatus('正在请求 Cloudflare Worker 读取公开分享页面…');
     const response=await fetch(worker.origin+worker.pathname.replace(/\/$/,''),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({url:parsed.url})});
     let data;try{data=await response.json()}catch{throw Error('Worker 返回的不是有效 JSON，请检查部署地址和 Worker 日志。')}
     if(!response.ok||!data.ok){const detail=data.diagnostics?('\n诊断信息：'+JSON.stringify(data.diagnostics)):'';throw Error((data.error||'获取分享内容失败（HTTP '+response.status+'）。')+detail)}
     const c=data.conversation||{},turns=toTurns(c.messages||[]);if(!turns.length)throw Error('分享页面已读取，但没有解析到可显示的用户或助手文本。');
     const id='cloud-share-'+(c.shareId||parsed.url.split('/').pop()),now=new Date().toISOString();
     const conv={id,title:$('shareTitleInput').value.trim()||c.title||'ChatGPT 分享对话',created:c.createdAt?(typeof c.createdAt==='number'?new Date(c.createdAt*1000).toISOString():new Date(c.createdAt).toISOString()):now,updated:c.updatedAt?(typeof c.updatedAt==='number'?new Date(c.updatedAt*1000).toISOString():new Date(c.updatedAt).toISOString()):now,turns,starred:false,sourceUrl:parsed.url,sourceType:parsed.kind,partial:!!c.partial,messageCount:c.messageCount||c.messages.length};
     const all=await window.TimelineDB.all(),old=all.find(x=>x.id===id);if(old)conv.starred=!!old.starred;await window.TimelineDB.put(conv);
     setStatus('导入成功：'+turns.length+' 个时间轴条目。'+(conv.partial?' 注意：/s/t_ 属于分享片段，通常不是完整历史对话。':''),'success');
     setTimeout(()=>location.reload(),1200);
   }catch(e){console.error(e);setStatus(e.message||'导入失败。','error')}
   finally{btn.disabled=false;btn.textContent='自动获取并导入'}
 }
 $('submitLinkImport').onclick=importShare;
})();
