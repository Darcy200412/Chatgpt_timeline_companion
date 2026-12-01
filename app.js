(function(){
const $=id=>document.getElementById(id);let conversations=[],activeId=null,activeTurn=0,filter="all",tab="timeline";
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(v,full=true)=>{if(!v)return"时间未知";const d=new Date(v);return isNaN(d)?"时间未知":full?d.toLocaleString("zh-CN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}):d.toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"});};
function toast(s){const t=$("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
function current(){return conversations.find(c=>c.id===activeId);}
function searchText(c){return[c.title,...c.turns.flatMap(t=>[t.question,t.answer])].join(" ").toLowerCase();}
function list(){const q=$("searchInput").value.trim().toLowerCase(),arr=conversations.filter(c=>(filter!=="starred"||c.starred)&&(!q||searchText(c).includes(q))).sort((a,b)=>new Date(b.updated)-new Date(a.updated));$("conversationCount").textContent=conversations.length+" 个会话";$("conversationList").innerHTML=arr.length?arr.map(c=>`<div class="conversation-item ${c.id===activeId?"active":""}" data-id="${esc(c.id)}"><strong>${esc(c.title)}</strong><small>${fmt(c.updated)} · ${c.turns.length} 个问题 ${c.starred?"· ★":""}</small></div>`).join(""):`<div class="empty-side"><strong>没有找到匹配的对话</strong><p>尝试其他关键词或切换筛选条件。</p></div>`;document.querySelectorAll(".conversation-item").forEach(e=>e.onclick=()=>select(e.dataset.id));}
function select(id){activeId=id;activeTurn=0;list();view();}
function view(){const c=current();if(!c){$("welcome").classList.remove("hidden");$("conversationView").classList.add("hidden");return;}$("welcome").classList.add("hidden");$("conversationView").classList.remove("hidden");$("conversationTitle").textContent=c.title;$("conversationDate").textContent="创建于 "+fmt(c.created);$("conversationMeta").textContent=fmt(c.created)+" · "+c.turns.length+" 个用户问题";$("questionCount").textContent=c.turns.length+" 个问题";$("starConversation").textContent=c.starred?"★":"☆";$("starConversation").classList.toggle("on",!!c.starred);timeline();full();setTab(tab);}
function timeline(){const c=current();$("questionTimeline").innerHTML=c.turns.map((t,i)=>`<div class="question-card ${i===activeTurn?"selected":""}" data-i="${i}"><time>${fmt(t.time,false)}</time><strong>${esc(t.question)}</strong><div class="q-index">问题 ${i+1} / ${c.turns.length}</div></div>`).join("");document.querySelectorAll(".question-card").forEach(e=>e.onclick=()=>{activeTurn=+e.dataset.i;timeline();});const t=c.turns[activeTurn];if(t)$("answerDetail").innerHTML=`<div class="detail-time">${fmt(t.time)} · 问题 ${activeTurn+1}</div><h2 class="detail-question">${esc(t.question)}</h2><div class="summary-box"><label>回答摘要 · 本地提炼</label><p>${esc(t.summary)}</p></div><div class="answer-label">CHATGPT 回答</div><div class="answer-body">${esc(t.answer||"导出文件中没有找到对应的助手回答。")}</div>`;}
function full(){const c=current();$("fullChatPane").innerHTML=c.turns.map((t,i)=>`<section class="chat-turn user"><div class="role">YOU · 问题 ${i+1}</div><time>${fmt(t.time)}</time><h3>${esc(t.question)}</h3></section><section class="chat-turn assistant"><div class="role">CHATGPT</div><p>${esc(t.answer||"无文本回答")}</p></section>`).join("");}
function setTab(v){tab=v;$("timelinePane").classList.toggle("hidden",v!=="timeline");$("fullChatPane").classList.toggle("hidden",v!=="all");document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===v));}
async function importFile(file){try{const parsed=TimelineParser.parseExport(JSON.parse(await file.text()));if(!parsed.length){toast("文件中没有找到可显示的用户问题。");return;}const old=new Map(conversations.map(c=>[c.id,c]));parsed.forEach(c=>{if(old.has(c.id))c.starred=!!old.get(c.id).starred;});await TimelineDB.putMany(parsed);conversations=await TimelineDB.all();if(!activeId||!conversations.some(c=>c.id===activeId))activeId=parsed[0].id;list();view();toast("成功导入 "+parsed.length+" 个会话。");}catch(e){console.error(e);toast("导入失败："+e.message);}$("fileInput").value="";}
function download(){const b=new Blob([JSON.stringify(conversations,null,2)],{type:"application/json"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download="timeline-companion-backup.json";a.click();URL.revokeObjectURL(u);}
async function init(){conversations=await TimelineDB.all();list();if(conversations.length){activeId=conversations[0].id;view();}$("fileInput").onchange=e=>e.target.files[0]&&importFile(e.target.files[0]);$("searchInput").oninput=list;document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));list();});document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>setTab(b.dataset.tab));$("starConversation").onclick=async()=>{const c=current();if(c){c.starred=!c.starred;await TimelineDB.put(c);view();list();}};$("backupBtn").onclick=download;if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(console.warn);}
init().catch(e=>{console.error(e);toast("数据库初始化失败，请使用 Safari 打开。")});
})();

/* Local-only ChatGPT share-link + pasted transcript importer.
   No fetch(), proxy, external API, or network transmission is used. */
(function(){
 const $=id=>document.getElementById(id);
 if(!$("openLinkImport")) return;
 const modal=$("linkModal"), status=$("linkImportStatus");
 function setStatus(s,kind){status.textContent=s||"";status.className="import-status"+(kind?" "+kind:"");}
 function open(){modal.classList.remove("hidden");setStatus("");}
 function close(){modal.classList.add("hidden");}
 $("openLinkImport").onclick=open;
 $("closeLinkImport").onclick=close;
 $("cancelLinkImport").onclick=close;
 modal.addEventListener("click",e=>{if(e.target===modal)close();});

 function validateShareUrl(raw){
   let u;try{u=new URL(raw.trim());}catch{throw Error("请输入有效的 ChatGPT 分享链接。");}
   if(u.protocol!=="https:"||!["chatgpt.com","www.chatgpt.com","chat.openai.com"].includes(u.hostname.toLowerCase()))
     throw Error("仅支持 ChatGPT 官方 HTTPS 分享链接。");
   const m=u.pathname.match(/^\/share\/([A-Za-z0-9_-]+)\/?$/);
   if(!m)throw Error("链接必须是 /share/ 格式；普通 /c/ 私人会话链接不支持。");
   return "https://chatgpt.com/share/"+m[1];
 }
 function parseTranscript(text){
   const lines=text.replace(/\r/g,"").split("\n");
   const turns=[];
   let current=null, role=null, buffer=[];
   const userRe=/^(?:you|user|你|用户)\s*[:：]\s*(.*)$/i;
   const assistantRe=/^(?:chatgpt|assistant|gpt|助手)\s*[:：]\s*(.*)$/i;
   function flush(){
     if(!current)return;
     const value=buffer.join("\n").trim();
     if(role==="user")current.question=value;
     else if(role==="assistant")current.answer=(current.answer?current.answer+"\n\n":"")+value;
     buffer=[];
   }
   for(const line of lines){
     const um=line.match(userRe), am=line.match(assistantRe);
     if(um){flush();if(current&&current.question)turns.push(current);current={question:"",answer:"",time:null};role="user";buffer=[um[1]];}
     else if(am){flush();if(!current)current={question:"",answer:"",time:null};role="assistant";buffer=[am[1]];}
     else if(current && role){buffer.push(line);}
   }
   flush();if(current&&current.question)turns.push(current);
   return turns.filter(t=>t.question.trim()).map((t,i)=>({...t,id:"local-"+i,summary:summarize(t.answer),order:i}));
 }
 function summarize(text){
   const t=String(text||"").replace(/\s+/g," ").trim();
   if(!t)return "暂无可提取的文字摘要。";
   const parts=t.split(/(?<=[。！？.!?])\s+/).filter(Boolean);
   const s=parts.slice(0,2).join(" ")||t.slice(0,150);
   return s.length>220?s.slice(0,217)+"…":s;
 }
 async function importLocal(){
   const button=$("submitLinkImport");
   try{
     const url=validateShareUrl($("shareUrlInput").value);
     const transcript=$("transcriptInput").value.trim();
     if(!transcript)throw Error("请先粘贴分享页面中的对话文本。");
     button.disabled=true;button.textContent="正在本地解析…";
     setStatus("正在本机浏览器中解析，不会发送网络请求。");
     const turns=parseTranscript(transcript);
     if(!turns.length)throw Error("没有识别到用户问题。请确保复制内容带有 User/ChatGPT 或 用户/助手 角色标识。");
     const shareId=url.split("/").pop();
     const title=$("shareTitleInput").value.trim()||"ChatGPT 分享对话";
     const now=new Date().toISOString();
     const conversation={id:"local-share-"+shareId,title,created:now,updated:now,turns,starred:false,sourceUrl:url,sourceType:"chatgpt-share-local"};
     const all=await window.TimelineDB.all();
     const old=all.find(c=>c.id===conversation.id);
     if(old)conversation.starred=!!old.starred;
     await window.TimelineDB.put(conversation);
     setStatus("本地导入成功："+turns.length+" 个问题。","success");
     setTimeout(()=>location.reload(),700);
   }catch(e){setStatus(e.message||"导入失败。","error");}
   finally{button.disabled=false;button.textContent="本地解析并导入";}
 }
 $("submitLinkImport").onclick=importLocal;
})();
