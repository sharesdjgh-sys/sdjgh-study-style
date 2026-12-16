const axes = ["이동속도","공격속도","기술위력","사거리","밀어내기","버티기"];
const byId = id => document.getElementById(id);
const file = name => "media/" + name;
const media = (id, suffix = "") => file(id + suffix + ".webp");
let index = 0;
// The quick reference and the game-help window use the same default bindings.
const commonMoves=[
  ["좌우 이동","F 또는 H","← 또는 →","왼쪽 또는 오른쪽으로 움직여요."],
  ["점프 · 2단 점프","T","↑","공중에서 한 번 더 누르면 2단 점프!"],
  ["빠른 낙하","G","↓","내려오는 중에 아래를 눌러요."],
  ["발판 내려가기","G + T","↓ + ↑","통과할 수 있는 발판에서 아래를 누른 채 점프해요."],
  ["기본 공격","D","/","가까운 상대를 빠르게 때려요."],
  ["모아 공격","S",".","길게 눌렀다 놓아요. 최대 1초까지 모을 수 있어요."],
  ["위 공격","T + D","↑ + /","머리 위의 상대를 위로 띄워요."],
  ["아래 공격","G + D","↓ + /","발밑을 공격해요. 공중에서도 쓸 수 있어요."],
  ["점프 후 아래 공격","T 후 G + D","↑ 후 ↓ + /","점프한 뒤 위 키를 떼고 아래 공격을 써요."],
  ["회피","왼쪽 Shift","오른쪽 Shift","바라보는 방향으로 움직이며 잠시 무적이 돼요."],
  ["패링","F 또는 H","← 또는 →","맞기 직전에 상대가 있는 쪽을 한 번 눌러요."],
  ["고유 기술","A",",","별 1개를 써요."],
  ["필살기","E",";","별 3개를 모아 한 번에 써요."]
];
const punctuation={"/":"슬래시",".":"마침표",",":"쉼표",";":"세미콜론"};
function moveRows(withTips){
  return commonMoves.map(([name,p1,p2,tip])=>`<tr><th scope="row">${name}${withTips?"<small>"+tip+"</small>":""}</th><td>${p1}</td><td>${!withTips && punctuation[p2]?p2+" ("+punctuation[p2]+")":p2}</td></tr>`).join("");
}
byId("helpRows").innerHTML=moveRows(false);
byId("commonRows").innerHTML=moveRows(true);
const common=byId("common");
byId("printCommon").onclick=()=>window.print();
const keyToggle=byId("keyToggle");
keyToggle.onclick=()=>{
  const expand=keyToggle.getAttribute("aria-expanded")!=="true";
  keyToggle.setAttribute("aria-expanded",String(expand));
  if(expand)keyToggle.scrollIntoView({block:"start"});
};
for(const demo of common.querySelectorAll(".example")){
  demo.onclick=()=>{
    for(const item of common.querySelectorAll(".example"))item.classList.remove("playing");
    void demo.offsetWidth;
    demo.classList.add("playing");
  };
}

function plot(ratings) {
  const chart = byId("chart");
  chart.setAttribute("aria-label", "5점 만점. "+axes.map((a,i) => a+" "+ratings[i]+"점").join(", "));
  const point = (i,level) => {
    const radians = i * Math.PI / 3;
    return [165 + Math.sin(radians)*level*18,142 - Math.cos(radians)*level*18];
  };
  const polygon = values => values.map((v,i) => point(i,v).join(",")).join(" ");
  const rings = [1,2,3,4,5].map(r => '<polygon points="'+polygon(axes.map(()=>r))+'"/>').join("");
  const spokes = axes.map((_,i)=>'<path d="M165 142 L'+point(i,5).join(" ")+'"/>').join("");
  const vertices = ratings.map((v,i) => {
    const [x,y] = point(i,v);
    return `<circle cx="${x}" cy="${y}" r="4.5"/>`;
  }).join("");
  const labels = [[165,18],[285,80],[285,190],[165,259],[45,190],[45,80]];
  const text = labels.map(([x,y],i)=>`<text x="${x}" y="${y}">${axes[i]}<tspan x="${x}" dy="18">${ratings[i].toFixed(1)}</tspan></text>`).join("");
  chart.innerHTML = `<g class="grid">${rings}${spokes}</g><polygon class="region" points="${polygon(ratings)}"/>${vertices}${text}`;
}

const openDialog = id => {
  byId(id).showModal();
  byId(id).scrollTop=0;
};
byId("controls").onclick=()=>openDialog("guide");
const matchShots = [
  {
    id:"round-start",
    alt:"별빛 호수에서 모아와 멜로가 하트 3개씩으로 대결을 시작하는 모습",
    caption:"양쪽 하트는 남은 목숨이에요. 가운데 숫자 90은 남은 시간이에요."
  },
  {
    id:"melo-match",
    alt:"겨울 교정에서 멜로의 체력이 47로 줄고 하트 3개는 그대로인 모습",
    caption:"멜로의 체력은 47이지만 하트는 아직 3개예요. 체력이 0이 되면 하트가 하나 줄어요."
  },
  {
    id:"round-fall",
    alt:"가을 교정에서 모아와 멜로 사이에 낭떠러지가 있고 화면 위에 낙사 주의가 뜬 모습",
    caption:"두 발판 사이로 떨어지면 체력이 가득 차 있어도 하트를 하나 잃어요."
  }
];
const preview=byId("real").querySelector("img");
preview.src=media(matchShots[0].id);
preview.alt=matchShots[0].alt;
let photoIndex=0;
function photo(i) {
  photoIndex=i;
  const shot=matchShots[i];
  byId("screen").src=media(shot.id);
  byId("screen").alt=shot.alt;
  byId("caption").textContent=(i+1)+" / "+matchShots.length+"　"+shot.caption;
}
byId("real").onclick=()=>{photo(0);openDialog("gallery");};
byId("nextShot").onclick=()=>photo((photoIndex+1)%matchShots.length);

// Same 4 × 2 × 2 order as the visual, auditory, tactile and movement profiles.
const questions=[
  ["새 기술을 익힐 때 나는?", "동작을 눈으로 먼저 봐요", "설명을 듣고 리듬을 기억해요", "직접 버튼을 눌러 봐요", "몸으로 동작을 따라 해요"],
  ["연습 시간이 생겼다면?", "혼자 집중해서 연습할래", "친구와 서로 알려 줄래"],
  ["경기가 시작되면?", "미리 정해 둔 순서대로!", "상황에 따라 즉흥적으로!"]
];
function quiz(answers) {
  const panel=byId("questions");
  const step=answers.length;
  if(step===questions.length) {
    const best=answers[0]*4+answers[1]*2+answers[2];
    const c=crew[best];
    panel.innerHTML=`<img src="${media(c.id,"-head")}" alt=""><h3>${c.name} 추천!</h3>
      <p>${c.habit} ${c.summary}</p><button class="ink">${c.name} 만나보기</button><button>다시 고르기</button>`;
    panel.querySelector("h3").tabIndex=-1;
    panel.querySelector(".ink").onclick=()=>{byId("quiz").close();openCharacter(best);};
    panel.lastElementChild.onclick=()=>quiz([]);
  } else {
    const [q,...options]=questions[step];
    panel.innerHTML=`<small>${step+1} / ${questions.length}</small><h3 tabindex="-1">${q}</h3>`+
      options.map(label=>`<button>${label}</button>`).join("");
    panel.querySelectorAll("button").forEach((btn,i)=>btn.onclick=()=>quiz([...answers,i]));
  }
  panel.querySelector("h3").focus();
}
document.querySelectorAll(".quizStart").forEach(btn=>btn.onclick=()=>{openDialog("quiz");quiz([]);});
const buttons = {
  basic:["기본 공격",0,"D","/"], skill:["고유 기술",1,"A",","], ultimate:["필살기",3,"E",";"]
};
function move(c,key) {
  const [kind,cost,p1,p2]=buttons[key];
  const [label,desc,range] = key==="basic"?["기본 공격","상대에게 다가가서 한 대 쳐요.","5~8"]:c[key];
  const price=cost?`별 ${cost}개`:"맞히면 별 +1";
  return `<button class="move" data-move="${key}" aria-label="${label}, ${price}, 피해 ${range}">
    <img src="${media(c.id,key==="basic"?"-pose-attack":"-"+key)}" alt="">
    <span><span class="cost">${cost?kind+" · ":""}${price} · 피해 ${range}</span>
    <strong>${label}</strong><span class="desc">${desc}</span>
    <span class="bindings">1P <kbd>${p1}</kbd>   2P <kbd>${p2}</kbd></span></span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z" fill="currentColor"/></svg>
  </button>`;
}
// The list is the entry screen. Only an explicit selection opens practice.
function showPage() {
  const i=crew.findIndex(c=>"#"+c.id===location.hash);
  const detail=i!==-1;
  byId("crew").hidden=common.hidden=byId("controls").hidden=byId("overview").hidden=document.querySelector(".brand").hidden=detail;
  byId("details").hidden=byId("practice").hidden=document.querySelector(".more").hidden=byId("back").hidden=!detail;
  window.scrollTo({top:0,behavior:"instant"});
  if(!detail) {
    if(location.hash==="#common")common.scrollIntoView({behavior:"instant"});
    if(location.hash==="#overview")byId("overview").scrollIntoView({behavior:"instant"});
    if(document.body.dataset.character) {
      reset();
      delete document.body.dataset.character;
      document.body.style.removeProperty("--accent");
      const group=groups.find(g=>g.members.includes(index));
      showGroup(group);
      group.panel.children[group.members.indexOf(index)].focus({preventScroll:true});
    }
    return;
  }
  if(!document.body.dataset.character) free=true;
  index=i;
  const c=crew[index];
  setTheme(groups.find(group=>group.members.includes(i)));
  document.body.dataset.character=c.id;
  document.body.style.setProperty("--accent",c.color);
  byId("identity").textContent=c.name;
  byId("intro").textContent=c.summary;
  byId("position").textContent=String(order.indexOf(i)+1).padStart(2,"0")+" / "+crew.length;
  byId("portrait").src=cover(c);
  byId("moves").innerHTML=["skill","ultimate"].map(key=>{
    const [label,effect,damage]=c[key];
    const kind=key==="skill"?"고유 기술 · 별 1개":"필살기 · 별 3개";
    return `<div class="fact"><img src="${media(c.id,"-"+key)}" alt="">
      <div><small>${kind} · 피해 ${damage}</small><strong>${label}</strong><p>${effect}</p></div></div>`;
  }).join("");
  byId("pickText").textContent=c.name+"의 기술";
  byId("bioName").textContent=c.name+"의 전투 스타일";
  byId("weakness").textContent=c.weak;
  byId("habit").textContent=c.traits.join(" · ")+"형. "+c.habit;
  byId("hint").textContent=c.tip;
  byId("training").textContent=c.name+" 기술 체험";
  const next=crew[neighbour(i,1)];
  byId("other").textContent=next.name+"도 만나보기 →";
  byId("swap").textContent=next.name+" 선택 ⇄";
  plot(c.ratings);
  byId("skills").innerHTML=Object.keys(buttons).map(key=>move(c,key)).join("");
  reset();
  byId("identity").focus({preventScroll:true});
}
function openCharacter(i){
  const method=byId("practice").hidden?"pushState":"replaceState";
  history[method]({fromList:history.state?.fromList || !byId("crew").hidden},"","#"+crew[i].id);
  showPage();
}
// Display types in tab order without changing the game data or the quiz indices.
const tabs=[...document.querySelectorAll(".types [role=tab]")];
const groups=tabs.map(tab=>{
  const panel=document.createElement("div");
  panel.id=tab.getAttribute("aria-controls");
  panel.setAttribute("role","tabpanel");
  panel.setAttribute("aria-labelledby",tab.id);
  byId("choices").append(panel);
  const members=crew.map((c,i)=>i).filter(i=>crew[i].traits[0]===tab.textContent.trim());
  return {tab,panel,members};
});
const order=groups.flatMap(group=>group.members);
function neighbour(i,offset){
  return order[(order.indexOf(i)+offset+order.length)%order.length];
}
function cover(c){
  return media(c.id,"-cover");
}
function setTheme(group){
  document.body.dataset.type=group.tab.id;
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.body).getPropertyValue("--sky").trim();
}
function showGroup(group){
  setTheme(group);
  for(const {tab,panel} of groups){
    const active=tab===group.tab;
    tab.setAttribute("aria-selected",active);
    tab.tabIndex=active?0:-1;
    panel.hidden=!active;
  }
  if(group.panel.childElementCount)return;
  for(const i of group.members){
    const c=crew[i];
    const btn=document.createElement("button");
    btn.dataset.id=c.id;
    btn.style.setProperty("--accent",c.color);
    btn.setAttribute("aria-label",c.name+" · "+c.tag+" 소개 보기");
    btn.innerHTML=`<span class="art" aria-hidden="true">
      <img src="${cover(c)}" alt="" draggable="false">
    </span>
    <span class="cardName"><strong>${c.name}</strong><small>${c.tag}</small>
    </span>`;
    btn.onclick=()=>openCharacter(i);
    group.panel.append(btn);
  }
}
for(const group of groups){
  group.tab.onclick=()=>showGroup(group);
}
function arrowNavigation(container,items,select){
  container.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const buttons=items();
    const i=buttons.indexOf(e.target);
    if(i===-1)return;
    const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:buttons.length-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();
    const button=buttons[(next+buttons.length)%buttons.length];
    if(select)button.click();
    button.focus();
  });
}
arrowNavigation(document.querySelector(".types"),()=>tabs,true);
arrowNavigation(byId("choices"),()=>[...byId("choices").querySelectorAll('[role="tabpanel"]:not([hidden]) button')],false);
showGroup(groups[0]);
function step(offset){
  openCharacter(neighbour(index,offset));
}
byId("next").onclick=byId("other").onclick=()=>step(1);
byId("prev").onclick=()=>step(-1);
function practice(){
  byId("practice").scrollIntoView({behavior:"instant"});
  byId("training").focus({preventScroll:true});
}
byId("try").onclick=practice;
byId("swap").onclick=()=>{step(1);practice();};
byId("up").onclick=()=>{
  window.scrollTo({top:0,behavior:"instant"});
  byId("identity").focus({preventScroll:true});
};
byId("all").onclick=byId("back").onclick=()=>{
  if(history.state?.fromList) history.back();
  else {
    history.replaceState(null,"","#home");
    showPage();
  }
};
window.addEventListener("hashchange",showPage);
// One-stock practice. Basic attacks step into range automatically and grant one full star.
const stage=byId("stage"), actor=byId("actor"), target=byId("target"), shot=byId("shot");
const movie=byId("movie"), feedback=byId("feedback");
const pose=(c,name)=>media(c.id,"-pose-"+name);
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let health, stars, busy, free=false, run=0, hops, jumping=false, lastMove;
function meter() {
  byId("stars").innerHTML=[0,1,2].map(i=>`<img alt="" src="media/star.webp" class="${i>=stars?"empty":""}">`).join("");
  byId("stars").setAttribute("aria-label","별 "+stars+"개");
  byId("hp").textContent="체력 "+health;
  byId("fill").style.width=health+"%";
  for(const btn of byId("skills").children) {
    const key=btn.dataset.move;
    btn.classList.toggle("locked",buttons[key][1]>stars);
    btn.classList.toggle("ready",key==="ultimate" && stars===3);
    btn.disabled=!health;
  }
}
function reset(){
  run++;busy=false;jumping=false;
  clearTimeout(hops);hops=null;
  movie.pause();movie.controls=false;
  movie.removeAttribute("src");movie.load();
  for(const a of stage.getAnimations({subtree:true})) a.cancel();
  stage.className="";
  target.style.translate="";actor.style.left="";
  health=100;stars=free?3:0;lastMove="";
  const c=crew[index],rival=crew[(index+1)%crew.length];
  actor.style.left=origin(c);
  actor.src=pose(c,"idle");target.src=pose(rival,"idle");
  const wave=c.style==="wave" && c.id!=="melo";
  shot.classList.toggle("wave",wave);
  if(["book","plane","block","wave"].includes(c.style) && !wave) shot.src=media(c.id,"-shot");
  else shot.removeAttribute("src");
  byId("player").textContent=c.name;
  byId("opponent").textContent=rival.name;
  shot.hidden=byId("burst").hidden=byId("victory").hidden=true;
  byId("damage").textContent="";
  byId("banner").src=media(c.id,"-banner");
  byId("bannerText").textContent=c.ultimate[0];
  byId("free").setAttribute("aria-pressed",free);
  byId("challenge").setAttribute("aria-pressed",!free);
  byId("skills").removeAttribute("aria-busy");
  byId("mission").textContent=free?"별이 무제한이에요. 원하는 기술을 바로 써 보세요.":"오늘의 도전 · 별 3개를 모아 필살기로 마무리해 보세요!";
  byId("difference").textContent=(free?"자유 체험에서는 별을 바로 채워 줘요.":"연습에서는 기본 공격 한 번에 별 1개를 얻어요.")+" 실전에서는 주고받은 피해에 따라 조금씩 차요.";
  feedback.textContent=free?"고유 기술과 필살기의 크기와 위력을 비교해 보세요.":"기본 공격을 눌러 첫 별을 모아 보세요!";
  meter();
  for(const key of ["run","attack","skill","hurt","jump"]){
    const preload=new Image();
    preload.src=pose(["hurt","jump"].includes(key)?rival:c,key);
  }
}
// Jumps start after the player learns to charge. Free practice always has a stationary target.
function scheduleHop(){
  if(free || reduce.matches || !health || hops) return;
  const generation=run;
  const hop=async()=>{
    if(generation!==run || !health) return;
    if(!busy && !document.hidden && !document.querySelector("dialog[open]") && stage.getBoundingClientRect().top<innerHeight && stage.getBoundingClientRect().bottom>100){
      const rival=crew[(index+1)%crew.length];
      jumping=true;
      target.src=pose(rival,"jump");
      const arc=target.animate(Array.from({length:21},(_,i)=>{
        const t=i/20;
        return {translate:`${-18*4*t*(1-t)}% ${-86*4*t*(1-t)}%`};
      }),{duration:1100});
      await arc.finished.catch(()=>{});
      if(generation!==run)return;
      jumping=false;
      if(!busy)target.src=pose(rival,"idle");
    }
    hops=setTimeout(hop,2100);
  };
  hops=setTimeout(hop,1700);
}
// Demonstrate the trajectory of each skill. Range is scaled to the practice stage.
function origin(c){
  return c.style==="slam"?"44%":c.style==="whip"?"35%":"7%";
}
function demonstrate(c,big){
  const {style,id}=c;
  const curve=fn=>Array.from({length:31},(_,i)=>fn(i/30));
  if(["book","plane","block","wave"].includes(style)){
    shot.hidden=false;
    const speed={book:700,plane:690,block:820,wave:520}[style];
    const path=curve(t=>{
      const lift=style==="plane"?3*Math.sin(2*Math.PI*t):4*t*(1-t)*(style==="book"?14:style==="block"?26:0);
      const spin=style==="book" || style==="block"?360*t:0;
      return {left:(23+t*53)+"%",bottom:(29+lift)+"%",transform:"translate(-50%,50%) rotate("+spin+"deg)"};
    });
    return shot.animate(path,{duration:speed/(big?1.2:1),fill:"forwards"});
  }
  const hop=style==="hop", slide=style==="slide", slam=style==="slam", whip=style==="whip";
  const path=curve(t=>{
    const height=hop?(id==="bani"?33:15):slam?9:0;
    const left=slam||whip?origin(c):(7+39*t)+"%";
    const tilt=slam?(-38*Math.sin(Math.PI*t)+12*t):whip?18*Math.sin(2*Math.PI*t):slide?-9:0;
    const scale=big?1+.46*Math.min(t*4,1):1;
    return {left,bottom:(10+height*4*t*(1-t))+"%",
      transform:"rotate("+tilt+"deg) scale("+scale+","+(slide?scale*.8:scale)+")"};
  });
  return actor.animate(path,{duration:hop?680:slam?570:slide?475:360,fill:"forwards"});
}
function finish(){
  clearTimeout(hops);
  const c=crew[index];
  byId("win").textContent=free?"연습 성공!":lastMove==="ultimate"?"도전 성공!":"첫 KO!";
  feedback.textContent=!free && lastMove!=="ultimate"?"이번엔 마지막 한 방을 필살기로 노려 보세요.":"목숨 하나를 뺏었어요! 실전에서는 두 라운드를 먼저 이기면 승리예요.";
  movie.poster=media(c.id);
  movie.src=file(c.id+"-win.mp4");
  byId("victory").hidden=false;
  if(!reduce.matches)movie.play().catch(()=>{if(health===0)movie.controls=true;});
  else movie.controls=true;
}
async function launch(key){
  if(busy || !health)return;
  const basic=key==="basic",big=key==="ultimate";
  const [kind,cost]=buttons[key];
  if(stars<cost){
    feedback.textContent=kind+"에 별 "+(cost-stars)+"개가 더 필요해요. 기본 공격으로 모아 보세요.";
    if(!reduce.matches)byId("stars").animate([{transform:"scale(1)"},{transform:"scale(1.35)"},{transform:"scale(1)"}],350);
    return;
  }
  const id=run,c=crew[index],rival=crew[(index+1)%crew.length];
  const [label,,range]=basic?["기본 공격","","5~8"]:c[key];
  const [min,max]=range.split("~").map(Number);
  const power=min+Math.floor(Math.random()*(max-min+1));
  busy=true;
  stars-=cost;
  meter();
  byId("skills").setAttribute("aria-busy","true");
  stage.className=big?"casting big":"casting";
  feedback.textContent=basic?"다가가서 공격!":label.replace(/!$/,"")+"! 별 "+cost+"개를 썼어요.";
  if(big) byId("burst").hidden=false;
  actor.src=pose(c,basic?"run":"attack");
  if(basic){
    if(!reduce.matches)actor.animate([{left:origin(c)},{left:"45%"},{left:"45%"},{left:origin(c)}],{duration:630,easing:"ease-in-out"});
    else actor.style.left="45%";
  }
  await delay(reduce.matches?45:big?650:basic?245:180);
  if(id!==run)return;
  actor.src=pose(c,basic?"attack":"skill");
  let impactMotion;
  if(!basic && !reduce.matches){
    const flight=demonstrate(c,big);
    await flight.finished.catch(()=>{});
    if(id!==run)return;
    if(flight.effect.target===shot) flight.cancel();
    else impactMotion=flight;
  }
  const lift=(stage.getBoundingClientRect().bottom-target.getBoundingClientRect().bottom)/stage.clientHeight - .10;
  const missed=jumping && !big && lift>.23;
  shot.hidden=byId("burst").hidden=true;
  if(!missed) for(const anim of target.getAnimations()) anim.cancel();
  if(missed){
    feedback.textContent="상대가 뛰어올라 피했어요! 땅에 내려올 때를 노려요.";
    byId("damage").textContent="회피!";
  }else{
    target.src=pose(rival,"hurt");
    stage.classList.add("impact");
    byId("damage").textContent="−"+power;
    lastMove=key;
    health=Math.max(0,health-power);
    if(basic && stars<3)stars++;
    meter();
    feedback.textContent=free?label+" 명중! 체력이 "+health+" 남았어요.":stars===3?"별 3개 완성! "+c.ultimate[0]+" 발동 가능!":stars? "별 "+stars+"개! 고유 기술을 쓰거나 3개까지 모아 보세요.":"명중! 다시 기본 공격으로 별을 모아 보세요.";
  }
  await delay(basic?405:550);
  if(id!==run)return;
  impactMotion?.cancel();
  actor.style.left=origin(c);
  actor.src=pose(c,"idle");
  target.src=pose(rival,jumping?"jump":"idle");
  stage.className="";
  byId("damage").textContent="";
  if(free)stars=3;
  meter();
  busy=false;
  byId("skills").removeAttribute("aria-busy");
  if(!health)finish();
  else scheduleHop();
}
byId("skills").onclick=e=>{
  const btn=e.target.closest("[data-move]");
  if(btn)launch(btn.dataset.move);
};
document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector("dialog[open]"))return;
  if(byId("practice").hidden)return;
  const rect=stage.getBoundingClientRect();
  if(rect.bottom<100 || rect.top>=innerHeight)return;
  const key={KeyD:"basic",Slash:"basic",KeyA:"skill",Comma:"skill",KeyE:"ultimate",Semicolon:"ultimate"}[e.code];
  if(key)launch(key);
});
byId("reset").onclick=byId("playAgain").onclick=reset;
byId("free").onclick=()=>{if(!free){free=true;reset();}};
byId("challenge").onclick=()=>{if(free){free=false;reset();}};
showPage();
