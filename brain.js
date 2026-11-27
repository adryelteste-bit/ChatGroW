let concepts=[];
const normalize=s=>s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
const stop=new Set(["o","a","os","as","um","uma","de","do","da","dos","das","em","no","na","nos","nas","e","ou","que","qual","quais","quem","como","quando","onde","por","para","com","me","voce","você","eu","um","uma","é","ser","foi","sao","são","isso","essa","esse","este","esta","sobre","pode","favor","quero","saber","diga","explique","fale","meu","minha","seu","sua","pra","pro"]);
function words(s){return normalize(s).split(" ").filter(x=>x&&!stop.has(x))}
function findConcepts(q){let nq=normalize(q), found=[];for(const c of concepts){let best=0,matched="";for(const a of c.aliases){let na=normalize(a);if(!na)continue;let score=0;if(nq.includes(na))score=na.includes(" ")?1.3:1;else{let parts=na.split(" ");let hit=parts.filter(p=>words(q).includes(p)).length;score=hit/parts.length*.72;}if(score>best){best=score;matched=a;}}if(best>=.5)found.push({c,score:best,matched});}return found.sort((a,b)=>b.score-a.score)}
function has(q,patterns){return patterns.some(p=>normalize(q).includes(normalize(p)))}
function definition(c){return c.definicao}
function buildAnswer(q,found){
 if(has(q,["oi","ola","olá","e ai","e aí","opa","bom dia","boa tarde","boa noite","tudo bem"]))return "Oi! 😊 Tudo bem? Pode mandar sua pergunta. Vou tentar entender os assuntos que você juntar na frase.";
 if(has(q,["obrigado","obrigada","valeu","muito obrigado"]))return "Por nada! 😊 Quando quiser, pode perguntar outra coisa.";
 if(!found.length)return "Ainda não consegui identificar o assunto principal da sua pergunta. Tente mencionar o tema com uma palavra mais específica, como “comida”, “saúde”, “Roblox” ou “internet”.";
 let cs=found.slice(0,3).map(x=>x.c), ids=new Set(cs.map(c=>c.id));
 let asksDef=has(q,["o que e","que e","o que significa","defina","define","quem e","quem foi"]);
 let asksUse=has(q,["para que","pra que","serve","funcao","utilidade","por que usamos","qual a importancia"]);
 let asksExamples=has(q,["exemplo","exemplos","como por exemplo","cite"]);
 let asksRelation=cs.length>1||has(q,["relacao","relaciona","junto","diferença","diferenca","comparar","comparacao","entre"]);
 let answer="";
 if(asksRelation && cs.length>=2){
   const [a,b]=cs;
   if(a.relacionados.includes(b.id)||b.relacionados.includes(a.id)){
     answer=`${a.nome[0].toUpperCase()+a.nome.slice(1)} e ${b.nome} estão relacionados. ${a.definicao} ${b.definicao} `;
     answer+=`Pensando nos dois juntos, ${a.funcao.charAt(0).toLowerCase()+a.funcao.slice(1)} Já ${b.nome} também tem seu papel: ${b.funcao.charAt(0).toLowerCase()+b.funcao.slice(1)}`;
   }else{
     answer=`Você mencionou ${cs.map(c=>c.nome).join(" e ")}. São assuntos diferentes, mas posso explicar cada um: `;
     answer+=cs.map(c=>`${c.nome}: ${c.definicao}`).join(" ");
   }
 }else if(asksUse){
   answer=cs.map(c=>`${c.nome[0].toUpperCase()+c.nome.slice(1)}: ${c.funcao}`).join("\n\n");
 }else if(asksExamples){
   answer=cs.map(c=>`Exemplos de ${c.nome}: ${c.exemplos.join(", ")}.`).join("\n\n");
 }else if(asksDef||cs.length===1){
   answer=cs.map(c=>c.definicao).join("\n\n");
 }else{
   answer=cs.map(c=>`${c.nome[0].toUpperCase()+c.nome.slice(1)}: ${c.definicao}`).join("\n\n");
 }
 if(cs.length===1 && !asksDef&&!asksUse&&!asksExamples){
   answer+=`\n\nSe quiser, também posso explicar para que serve ${cs[0].nome} ou dar exemplos.`;
 }
 return answer;
}
const chat=document.querySelector("#chat"),form=document.querySelector("#form"),input=document.querySelector("#question");
function addBubble(text,cls,matched=[]){const el=document.createElement("div");el.className="bubble "+cls;el.textContent=text;if(cls==="bot"&&matched.length){const meta=document.createElement("span");meta.className="matched";meta.textContent="ASSUNTOS IDENTIFICADOS: "+matched.join(" • ");el.appendChild(meta)}chat.appendChild(el);chat.scrollTop=chat.scrollHeight}
function ask(q){addBubble(q,"user");let found=findConcepts(q);let response=buildAnswer(q,found);addBubble(response,"bot",found.map(x=>x.c.nome))}
form.addEventListener("submit",e=>{e.preventDefault();let q=input.value.trim();if(!q)return;ask(q);input.value="";input.focus()});
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>ask(b.dataset.q)));
fetch("concepts.json").then(r=>{if(!r.ok)throw Error("Não carregou");return r.json()}).then(data=>{concepts=data;document.querySelector("#status").textContent=`${concepts.length} conceitos com palavras relacionadas e respostas contextualizadas`}).catch(()=>{document.querySelector("#status").textContent="Não foi possível carregar concepts.json. Publique todos os arquivos juntos."});