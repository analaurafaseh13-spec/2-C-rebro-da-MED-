let sessao=null,D={},fila;
const local={ler:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},gravar:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},apagar:k=>{try{localStorage.removeItem(k)}catch{}}};
const ler=(k,p)=>D[k]??p;
const gravar=(k,v)=>{D[k]=v;guardar(true);clearTimeout(fila);fila=setTimeout(enviar,800)};
const guardar=pendente=>sessao&&local.gravar("u:"+sessao.id,{D,pendente});
const nuvem=()=>CONFIG.url&&CONFIG.chave;
const aviso=t=>{const e=document.querySelector("#estado");if(e)e.textContent=t};
async function rpc(f,corpo){const r=await fetch(CONFIG.url+"/rest/v1/rpc/"+f,{method:"POST",headers:{apikey:CONFIG.chave,"Content-Type":"application/json"},body:JSON.stringify(corpo)});if(!r.ok)throw Error(r.status);return r.json()}
async function enviar(){if(!sessao)return;if(!nuvem()){guardar(false);return aviso("Salvo só neste navegador")}
try{const foto=JSON.stringify(D);if(!await rpc("salvar",{p_codigo:sessao.codigo,p_dados:D}))throw Error();if(foto===JSON.stringify(D))guardar(false);aviso("✓ Salvo na sua conta")}catch{aviso("Sem conexão: salvo aqui, enviaremos depois")}}
addEventListener("online",enviar);
async function abrir(s){const c=local.ler("u:"+s.id);let servidor=s.dados;
if(servidor===undefined&&nuvem()){try{const r=await rpc("entrar",{p_codigo:s.codigo});if(!r)return sair();servidor=r.dados}catch{}}
sessao={id:s.id,nome:s.nome,codigo:s.codigo};local.gravar("sessao",sessao);
D=c&&(c.pendente||!servidor)?c.D:servidor||{};guardar(!!c?.pendente)}
async function sair(){clearTimeout(fila);if(sessao){await enviar();if(!local.ler("u:"+sessao.id)?.pendente&&nuvem())local.apagar("u:"+sessao.id)}local.apagar("sessao");location.hash="";location.reload()}
async function iniciar(pronto){const s=local.ler("sessao");const ok=()=>{document.body.classList.remove("fora");document.querySelector("#quem").textContent="Olá, "+sessao.nome;pronto();if(local.ler("u:"+sessao.id)?.pendente)enviar()};
document.querySelector("#sair").onclick=sair;
if(s){await abrir(s);return ok()}
document.body.classList.add("fora");const app=document.querySelector("#app");
app.innerHTML=`<section class="entrada"><img src="img/coracao.webp" alt="" width="90"><h1>2 Cérebro MED</h1><p>Entre com o seu código de acesso.</p><input id="cod" aria-label="Código de acesso" placeholder="Código de acesso" autocomplete="off" type="password"><button class="forte" id="ir">Entrar</button><p id="msg" class="erro" aria-live="polite"></p>${nuvem()?"":"<p><small>Modo demonstração: qualquer código entra e os dados ficam só neste navegador.</small></p>"}</section>`;
const cod=app.querySelector("#cod"),ir=app.querySelector("#ir"),msg=app.querySelector("#msg");
const entrar=async()=>{const codigo=cod.value.trim().toUpperCase();if(codigo.length<6){msg.textContent="Digite ao menos 6 caracteres.";return}ir.disabled=true;
try{const r=nuvem()?await rpc("entrar",{p_codigo:codigo}):{id:"demo-"+codigo,nome:"visitante"};if(!r){msg.textContent="Código inválido. Confira e tente de novo.";return}await abrir({...r,codigo});ok()}catch{msg.textContent="Não foi possível conectar. Tente novamente."}finally{ir.disabled=false}};
ir.onclick=entrar;cod.onkeydown=e=>e.key==="Enter"&&entrar()}
