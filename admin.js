/* Orvysion local CRM. No server auth or remote data collection. */
(()=>{'use strict';
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const KEY='orvysion-admin-vault-v1', enc=new TextEncoder(),dec=new TextDecoder();
const blank=()=>({clients:[],sites:[],campaign:null});
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const b64=b=>btoa(Array.from(new Uint8Array(b),v=>String.fromCharCode(v)).join(''));
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const uid=()=>crypto.randomUUID();
const phone=s=>String(s||'').replace(/\D/g,'');
const validPhone=s=>/^[1-9]\d{9,14}$/.test(s);
const eligible=c=>c.consent===true&&Boolean(c.source)&&validPhone(c.phone);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const segments=['Barbearia','Salão de beleza / Estética','Serralheria','Clínica / Consultório','Odontologia','Restaurante / Pizzaria','Academia','Pet shop','Imobiliária','Móveis planejados','Oficina / Auto center','Loja / Comércio','Contabilidade','Escritório / Serviços','Construção civil','Escola / Cursos','Hotel / Pousada','Indústria','Outros'];
const opportunities=['Criação de site','Redesign / melhoria de site','Loja virtual','Chatbot e automação','Parceria tecnológica','Suporte e manutenção de TI','Computadores e notebooks','Equipamentos e acessórios','Upgrades de hardware'];
const templates={
 'Criação de site':'Olá, {nome}! Aqui é da Orvysion Technology. Conforme sua autorização, gostaria de apresentar nossas soluções de sites profissionais, com planos a partir de R$ 150,00 e manutenção mensal. Podemos conversar sobre a presença digital da sua empresa? Se não quiser receber mensagens comerciais, é só nos avisar.',
 'Redesign / melhoria de site':'Olá, {nome}! Somos da Orvysion Technology. Podemos avaliar melhorias no site da sua empresa, como design, desempenho e integração com atendimento. Tem interesse em conversar? Se preferir não receber mensagens, basta avisar.',
 'Loja virtual':'Olá, {nome}! A Orvysion desenvolve lojas virtuais com catálogo, carrinho, pagamentos e atendimento. Podemos apresentar as opções para seu negócio? Se preferir não receber mensagens, basta avisar.',
 'Chatbot e automação':'Olá, {nome}! A Orvysion trabalha com chatbots, automação de atendimento e soluções digitais. Podemos entender sua rotina e apresentar uma proposta? Se preferir não receber mensagens, basta avisar.',
 'Parceria tecnológica':'Olá, {nome}! Somos da Orvysion Technology e gostaríamos de conversar sobre uma parceria tecnológica: sites, sistemas, automação, suporte de TI, manutenção de computadores e notebooks, equipamentos, acessórios e upgrades. Podemos apresentar nossas soluções? Se preferir não receber mensagens comerciais, é só avisar.',
 'Suporte e manutenção de TI':'Olá, {nome}! A Orvysion oferece suporte de TI, diagnóstico, manutenção e upgrades de computadores e notebooks. Podemos conversar sobre as necessidades da sua empresa? Se preferir não receber mensagens, basta avisar.',
 'Computadores e notebooks':'Olá, {nome}! A Orvysion oferece orientação para aquisição, montagem e melhoria de computadores e notebooks conforme a necessidade do seu negócio. Podemos conversar? Se preferir não receber mensagens, basta avisar.',
 'Equipamentos e acessórios':'Olá, {nome}! A Orvysion trabalha com soluções de informática, equipamentos e acessórios para empresas. Podemos entender suas necessidades e preparar uma cotação? Se preferir não receber mensagens, basta avisar.',
 'Upgrades de hardware':'Olá, {nome}! A Orvysion oferece avaliação e upgrades de computadores e notebooks, como memória RAM e SSD. Podemos conversar sobre seus equipamentos? Se preferir não receber mensagens, basta avisar.'
};
function matches(c,f){return (!f.segment||c.segment===f.segment)&&(!f.city||norm(c.city).includes(norm(f.city)))&&(!f.web||(c.web||'Não verificado')===f.web)&&(!f.opportunity||c.opportunity===f.opportunity)&&(!f.stage||c.stage===f.stage);}
function currentFilters(){return {segment:field('filter-segment'),city:field('filter-city'),web:field('filter-web'),opportunity:field('filter-opportunity'),stage:field('filter-stage')};}
function fillSelect(id,values){const e=$(id);values.forEach(v=>e.append(new Option(v,v)));}
fillSelect('client-segment',segments);fillSelect('filter-segment',segments);fillSelect('client-opportunity',opportunities);fillSelect('filter-opportunity',opportunities);fillSelect('campaign-template',opportunities);
const planPrices={'Essencial':[150,49.99],'Digital + Automação':[249.99,49.99],'Empresarial Premium':[499.99,79.99],'Loja Virtual':[999.99,79.99]};
let data=null,key=null,salt=null,working=false,idle=null,view='dashboard',revision=0;
function validEnvelope(v){return v&&v.version===1&&typeof v.salt==='string'&&typeof v.iv==='string'&&typeof v.cipher==='string'&&v.cipher.length<12000000&&un64(v.salt).length===16&&un64(v.iv).length===12;}
async function derive(password,s){const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function seal(d,k,s){const iv=rand(12);const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(d)));return {version:1,salt:b64(s),iv:b64(iv),cipher:b64(cipher)};}
async function openVault(v,k){const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(v.iv)},k,un64(v.cipher));const obj=JSON.parse(dec.decode(buf));if(!obj||!Array.isArray(obj.clients)||!Array.isArray(obj.sites))throw Error('Invalid vault');return obj;}
function stored(){const raw=localStorage.getItem(KEY);return raw?JSON.parse(raw):null;}
function status(text){$('app-status').textContent=text;}
function lockScreen(){const exists=!!localStorage.getItem(KEY);$('lock-title').textContent=exists?'Desbloquear painel':'Criar cofre administrativo';$('lock-desc').textContent=exists?'Informe a senha do cofre deste navegador.':'Primeiro acesso: crie uma senha forte com pelo menos 12 caracteres.';$('confirm-label').hidden=exists;$('confirm-password').required=!exists;$('unlock-btn').textContent=exists?'Desbloquear':'Criar cofre';$('password').value='';$('confirm-password').value='';$('lock').hidden=false;$('app').hidden=true;}
function resetIdle(){if(!data)return;clearTimeout(idle);idle=setTimeout(lock,600000);}
function lock(){if(working){resetIdle();return;}clearTimeout(idle);revision++;clearDiscovery();data=null;key=null;salt=null;['clients-body','sites-body','queue','dash-sites','prospects-body'].forEach(id=>$(id).replaceChildren());['client-form','site-form','campaign-form'].forEach(id=>$(id).reset());['client-id','client-osm-id','site-id','client-search','filter-city'].forEach(id=>$(id).value='');$('site-client').replaceChildren();['stat-clients','stat-production','stat-live','stat-monthly','dash-sales','dash-consent','queue-title','queue-count','app-status','prospect-count'].forEach(id=>$(id).textContent='');lockScreen();}
async function change(mutator){if(working||!data)return;working=true;const current=revision;try{const next=JSON.parse(JSON.stringify(data));mutator(next);const envelope=await seal(next,key,salt);if(current!==revision)return;localStorage.setItem(KEY,JSON.stringify(envelope));data=next;render();status('Alteração salva no cofre local.');}catch(e){status('Não foi possível salvar. Verifique o armazenamento do navegador.');}finally{working=false;resetIdle();}}
$('unlock-form').addEventListener('submit',async e=>{e.preventDefault();if(working)return;working=true;$('unlock-btn').disabled=true;$('lock-status').textContent='Desbloqueando...';try{const pw=$('password').value;let v=stored();if(v){if(!validEnvelope(v))throw Error('Invalid vault');salt=un64(v.salt);key=await derive(pw,salt);data=await openVault(v,key);}else{if(pw.length<12||pw!==$('confirm-password').value){$('lock-status').textContent='Confirme a mesma senha, com pelo menos 12 caracteres.';return;}salt=rand(16);key=await derive(pw,salt);data=blank();v=await seal(data,key,salt);localStorage.setItem(KEY,JSON.stringify(v));}revision++;$('password').value='';$('confirm-password').value='';$('lock-status').textContent='';$('lock').hidden=true;$('app').hidden=false;switchView('dashboard');render();resetIdle();}catch(e){data=null;key=null;salt=null;$('lock-status').textContent='Senha incorreta, cofre inválido ou armazenamento indisponível.';}finally{working=false;$('unlock-btn').disabled=false;}});
$('lock-btn').addEventListener('click',lock);['pointerdown','keydown'].forEach(e=>document.addEventListener(e,resetIdle,{passive:true}));
const titles={dashboard:'Visão geral',clients:'Clientes',campaign:'Disparos',sites:'Gerenciar sites',visitors:'Visitantes e cookies',settings:'Configurações'};
function switchView(v){if(!data||!titles[v])return;view=v;Object.keys(titles).forEach(k=>$('view-'+k).hidden=k!==v);all('[data-view]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.view===v)));$('page-title').textContent=titles[v];status('');}
all('[data-view]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));all('[data-jump]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.jump)));
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
function row(parent,cells){const tr=el('tr');cells.forEach(c=>{const td=el('td');if(typeof c==='string')td.textContent=c;else td.append(c);tr.append(td);});parent.append(tr);}
function empty(body,cols,text){const tr=el('tr'),td=el('td',text,'empty');td.colSpan=cols;tr.append(td);body.append(tr);}
function field(id){return $(id).value.trim();}
function resetClient(){$('client-form').reset();$('client-id').value='';$('client-osm-id').value='';}
function resetSite(){$('site-form').reset();$('site-id').value='';}
$('cancel-client').addEventListener('click',resetClient);$('cancel-site').addEventListener('click',resetSite);
$('client-form').addEventListener('submit',async e=>{e.preventDefault();const n=field('client-name'),p=phone(field('client-phone')),c=$('client-consent').checked,source=field('client-source');if(!n){status('Informe o nome do cliente.');return;}if(p&&!validPhone(p)){status('Informe o telefone com DDI, somente números.');return;}if(c&&(!source||!validPhone(p))){status('Registre o telefone e a origem da autorização.');return;}const id=field('client-id')||uid(),record={id,name:n,phone:p,email:field('client-email'),stage:field('client-stage'),consent:c,source,segment:field('client-segment'),city:field('client-city'),web:field('client-web'),website:field('client-website'),opportunity:field('client-opportunity'),osmId:field('client-osm-id')};await change(d=>{const i=d.clients.findIndex(x=>x.id===id);if(i<0)d.clients.push(record);else d.clients[i]=record;});resetClient();});
function editClient(c){$('client-id').value=c.id;$('client-osm-id').value=c.osmId||'';$('client-name').value=c.name;$('client-phone').value=c.phone;$('client-email').value=c.email;$('client-stage').value=c.stage;$('client-consent').checked=c.consent;$('client-source').value=c.source;$('client-segment').value=c.segment||'';$('client-city').value=c.city||'';$('client-web').value=c.web||'Não verificado';$('client-website').value=c.website||'';$('client-opportunity').value=c.opportunity||'';$('client-name').focus();}
function renderClients(){const body=$('clients-body');body.replaceChildren();const q=field('client-search').toLowerCase();const list=data.clients.filter(c=>[c.name,c.phone,c.email,c.segment,c.city,c.web,c.opportunity].join(' ').toLowerCase().includes(q));list.forEach(c=>{const actions=el('div');actions.append(button('Editar',()=>editClient(c)),button('Excluir',()=>{if(confirm('Excluir este cliente e desvincular seus projetos?'))change(d=>{d.clients=d.clients.filter(x=>x.id!==c.id);d.sites.forEach(x=>{if(x.client===c.id)x.client='';});if(d.campaign)d.campaign.items=d.campaign.items.filter(x=>x.id!==c.id);});},'danger'));row(body,[c.name+[c.segment,c.city,c.web,c.opportunity].filter(Boolean).map(x=>' · '+x).join(''),[c.phone,c.email].filter(Boolean).join(' / ')||'—',c.stage,el('span',eligible(c)?'Autorizado':'Não autorizado','tag'),actions]);});if(!list.length)empty(body,5,'Nenhum cliente encontrado.');const select=$('site-client'),old=select.value;select.replaceChildren();select.append(new Option('Sem vínculo',''));data.clients.forEach(c=>select.append(new Option(c.name,c.id)));select.value=data.clients.some(c=>c.id===old)?old:'';}
$('client-search').addEventListener('input',()=>{if(data)renderClients();});
$('site-plan').addEventListener('change',()=>{const p=planPrices[field('site-plan')];if(p){$('site-value').value=p[0];$('site-monthly').value=p[1];}});
$('site-form').addEventListener('submit',async e=>{e.preventDefault();const name=field('site-name'),url=field('site-url');if(!name)return;if(url){try{if(!['https:','http:'].includes(new URL(url).protocol))throw Error();}catch{status('Informe uma URL HTTP ou HTTPS válida.');return;}}const id=field('site-id')||uid(),value=Number(field('site-value')),paid=Number(field('site-paid')),monthly=Number(field('site-monthly'));if(![value,paid,monthly].every(x=>Number.isFinite(x)&&x>=0)||paid>value){status('Confira os valores: o recebido não pode superar o desenvolvimento.');return;}const record={id,name,url,client:field('site-client'),plan:field('site-plan'),value,paid,monthly,status:field('site-status'),due:field('site-due')};await change(d=>{const i=d.sites.findIndex(x=>x.id===id);if(i<0)d.sites.push(record);else d.sites[i]=record;});resetSite();});
function editSite(s){Object.entries({id:s.id,name:s.name,url:s.url,client:s.client,plan:s.plan,value:s.value,paid:s.paid,monthly:s.monthly,status:s.status,due:s.due}).forEach(([k,v])=>$('site-'+k).value=v);$('site-name').focus();}
function renderSites(){const b=$('sites-body');b.replaceChildren();data.sites.forEach(s=>{const actions=el('div');actions.append(button('Editar',()=>editSite(s)),button('Excluir',()=>{if(confirm('Excluir este projeto?'))change(d=>d.sites=d.sites.filter(x=>x.id!==s.id));},'danger'));const name=el('div',s.name);if(s.url){try{const u=new URL(s.url);if(['https:','http:'].includes(u.protocol)){const a=el('a','Abrir site');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';name.append(el('br'),a);}}catch{}}row(b,[name,(data.clients.find(c=>c.id===s.client)?.name||'Sem vínculo')+' / '+s.plan,el('span',s.status,'tag'),money(s.paid)+' / '+money(s.value),money(s.monthly)+' / '+(s.due||'Sem data'),actions]);});if(!data.sites.length)empty(b,6,'Nenhum projeto cadastrado.');}
function campaignQueue(d,limit,f={}){const seen=new Set();return d.clients.filter(c=>eligible(c)&&matches(c,f)).filter(c=>{if(seen.has(c.phone))return false;seen.add(c.phone);return true;}).slice(0,limit).map(c=>({id:c.id,status:'Pendente'}));}
function renderProspects(){if(!data)return;const f=currentFilters(),list=data.clients.filter(c=>matches(c,f)),count=campaignQueue(data,Infinity,f).length;const b=$('prospects-body');b.replaceChildren();$('prospect-count').textContent=list.length+' empresas encontradas na sua base • '+count+' contatos distintos autorizados para campanhas';list.forEach(c=>{const actions=el('div');actions.append(button('Editar cadastro',()=>{switchView('clients');editClient(c);}));row(b,[c.name,[c.segment,c.city].filter(Boolean).join(' / ')||'Não informado',c.web||'Não verificado',c.opportunity||'Não informada',eligible(c)?'Autorizado':'Não autorizado',actions]);});if(!list.length)empty(b,6,'Nenhuma empresa corresponde aos filtros. Cadastre novos contatos ou altere os filtros.');}
['filter-segment','filter-city','filter-web','filter-opportunity','filter-stage'].forEach(id=>$(id).addEventListener('input',renderProspects));
$('campaign-template').addEventListener('change',()=>{const t=templates[field('campaign-template')];if(t)$('campaign-text').value=t;});
$('research-maps').addEventListener('click',()=>{const f=currentFilters();const query=[f.segment||'empresas',f.city||'Uberlândia MG'].join(' em ');window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query),'_blank','noopener,noreferrer');});
$('research-google').addEventListener('click',()=>{const f=currentFilters();window.open('https://www.google.com/search?q='+encodeURIComponent([f.segment||'empresas',f.city||'Uberlândia MG'].join(' ')),'_blank','noopener,noreferrer');});
$('campaign-form').addEventListener('submit',e=>{e.preventDefault();const name=field('campaign-name'),message=field('campaign-text'),limit=Number(field('campaign-limit'));if(!name||!message)return;const f=currentFilters(),items=campaignQueue(data,limit,f);if(!items.length){status('Nenhum contato autorizado corresponde aos filtros selecionados.');return;}if(data.campaign&&!confirm('Substituir a campanha atual?'))return;change(d=>{d.campaign={name,message,items,filters:f};});});
function campaignUrl(c,message){return 'https://wa.me/'+c.phone+'?text='+encodeURIComponent(message.replaceAll('{nome}',c.name).replaceAll('{segmento}',c.segment||'empresa').replaceAll('{cidade}',c.city||'sua região'));}
function renderCampaign(){const q=$('queue');q.replaceChildren();const camp=data.campaign;$('queue-title').textContent=camp?camp.name:'Fila de contatos';if(!camp){$('queue-count').textContent='Prepare uma campanha para começar.';return;}$('queue-count').textContent=camp.items.filter(i=>i.status==='Enviado').length+' marcado(s) como enviado(s) de '+camp.items.length+' contatos.';camp.items.forEach(i=>{const c=data.clients.find(x=>x.id===i.id);if(!c)return;const r=el('div',undefined,'contact-row'),left=el('div');left.append(el('strong',c.name),el('p',c.phone+' · '+(eligible(c)?i.status:'Autorização ausente ou revogada'),'muted'));r.append(left);const acts=el('div',undefined,'actions');if(eligible(c)&&i.status!=='Enviado'){const a=el('a','Abrir WhatsApp');a.href=campaignUrl(c,camp.message);a.target='_blank';a.rel='noopener noreferrer';acts.append(a,button('Marcar enviado',()=>{if(confirm('Você já enviou a mensagem manualmente?'))change(d=>{const item=d.campaign.items.find(x=>x.id===i.id);if(item)item.status='Enviado';});}));}if(i.status==='Enviado')acts.append(button('Voltar a pendente',()=>change(d=>{d.campaign.items.find(x=>x.id===i.id).status='Pendente';})));r.append(acts);q.append(r);});}

/* Consulta municipal sob demanda; não extrai números nem envia mensagens. */
const osmCategories={
 'Barbearia':['["shop"="hairdresser"]'],
 'Salão de beleza / Estética':['["shop"~"^(hairdresser|beauty|cosmetics)$"]'],
 'Serralheria':['["craft"~"^(metal_construction|locksmith|blacksmith|welder)$"]'],
 'Clínica / Consultório':['["amenity"~"^(clinic|doctors)$"]','["healthcare"~"^(clinic|doctor|physiotherapist)$"]'],
 'Odontologia':['["amenity"="dentist"]','["healthcare"="dentist"]'],
 'Restaurante / Pizzaria':['["amenity"~"^(restaurant|fast_food|cafe)$"]'],
 'Academia':['["leisure"~"^(fitness_centre|sports_centre)$"]'],
 'Pet shop':['["shop"="pet"]','["amenity"="veterinary"]'],
 'Imobiliária':['["office"="estate_agent"]'],
 'Móveis planejados':['["shop"~"^(furniture|kitchen)$"]','["craft"="carpenter"]'],
 'Oficina / Auto center':['["shop"~"^(car_repair|car_parts|tyres|motorcycle_repair)$"]'],
 'Loja / Comércio':['["shop"]'],
 'Contabilidade':['["office"="accountant"]'],
 'Escritório / Serviços':['["office"]'],
 'Construção civil':['["craft"~"^(builder|plumber|electrician|painter)$"]','["office"="construction_company"]'],
 'Escola / Cursos':['["amenity"~"^(school|language_school|music_school|driving_school)$"]'],
 'Hotel / Pousada':['["tourism"~"^(hotel|guest_house|hostel)$"]'],
 'Indústria':['["man_made"="works"]'],
 'Outros':['["shop"]','["craft"]','["office"]']
};
const ufs=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
let discoveryResults=[],discoveryAbort=null,discoverySeq=0,lastDiscovery=0;
const municipalityCache=new Map();
function cityKey(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');}
async function resolveMunicipality(city,uf,signal){
 if(!/^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u.test(city)||!ufs.includes(uf))throw Error('Informe um município e UF válidos.');
 let list=municipalityCache.get(uf);
 if(!list){
  const response=await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/'+uf+'/municipios',{signal,referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('IBGE: HTTP '+response.status);
  list=await response.json();if(!Array.isArray(list))throw Error('IBGE: resposta inválida.');
  municipalityCache.set(uf,list);
 }
 const m=list.find(x=>cityKey(x.nome)===cityKey(city));
 if(!m)throw Error('Município não encontrado no IBGE para '+uf+'. Confira o nome e o estado.');
 if(!/^\d{7}$/.test(String(m.id)))throw Error('Código municipal inválido.');
 return {name:m.nome,id:String(m.id)};
}
function buildDiscoveryQuery(city,uf,segment,limit,code){
 if(!/^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u.test(city)||!ufs.includes(uf)||![20,40,60].includes(limit)||!/^\d{7}$/.test(code))throw Error('Informe um município e UF válidos.');
 const filters=osmCategories[segment]||['["shop"]','["craft"]','["office"]','["amenity"~"^(restaurant|clinic|doctors|dentist|veterinary)$"]'];
 return '[out:json][timeout:20];area["boundary"="administrative"]["admin_level"="8"]["IBGE:GEOCODIGO"="'+code+'"]->.city;('+filters.map(x=>'nwr(area.city)'+x+'["name"];').join('')+');out tags '+limit+';';
}
function safeWeb(raw){try{const u=new URL(raw);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)return u.href;}catch{}return '';}
function socialUrl(u){try{return /(^|\.)(instagram\.com|facebook\.com|fb\.com|wa\.me|whatsapp\.com|linktr\.ee|tiktok\.com)(\.br)?$/i.test(new URL(u).hostname);}catch{return false;}}
function projectDiscovery(elements,city,uf,segment){
 const seen=new Set(),out=[];
 for(const e of elements||[]){const t=e.tags||{};if(typeof t.name!=='string'||!t.name.trim()||!['node','way','relation'].includes(e.type)||!Number.isSafeInteger(e.id))continue;
 const id=e.type+'/'+e.id;if(seen.has(id))continue;seen.add(id);
 const w=safeWeb(t.website||t['contact:website']||t.url||'');
 const social=Boolean(t['contact:instagram']||t.instagram||t['contact:facebook']||t.facebook||socialUrl(w));
 const wa=Boolean([t['contact:whatsapp'],t.whatsapp].some(v=>typeof v==='string'&&v.trim()&&!/^(no|false|none|unknown)$/i.test(v.trim()))||(w&&/^(wa\.me|(?:api\.)?whatsapp\.com)$/i.test(new URL(w).hostname)));
 out.push({id,name:t.name.trim().slice(0,120),city:city+' - '+uf,segment:segment||'Outros',website:w&&!socialUrl(w)?w:'',web:w&&!socialUrl(w)?'Com site':social?'Somente redes sociais':'Não verificado',whatsapp:wa});
 }
 return out.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}
function clearDiscovery(){discoverySeq++;if(discoveryAbort)discoveryAbort.abort();discoveryAbort=null;discoveryResults=[];$('discovery-body').replaceChildren();$('discovery-status').textContent='';$('discovery-count').textContent='';$('discovery-search').disabled=false;$('discovery-city').value='';}
function contactFor(r){return data?.clients.find(c=>c.osmId===r.id);}
function chooseOpportunity(r){return field('filter-opportunity')||(r.web==='Com site'?'Redesign / melhoria de site':'Parceria tecnológica');}
function addDiscovery(r){if(!data)return;const c=contactFor(r);switchView('clients');if(c){editClient(c);return;}resetClient();$('client-osm-id').value=r.id;$('client-name').value=r.name;$('client-city').value=r.city;$('client-segment').value=r.segment;$('client-web').value=r.web;$('client-website').value=r.website;$('client-opportunity').value=chooseOpportunity(r);$('client-name').focus();status('Confira os dados e registre a autorização real antes de preparar mensagens.');}
function link(text,url){const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function renderDiscovery(){
 if(!data)return;const body=$('discovery-body');body.replaceChildren();const f=field('filter-web');
 const list=discoveryResults.filter(r=>!f||(f==='Sem site'&&r.web!=='Com site')||r.web===f);
 $('discovery-count').textContent=list.length+' de '+discoveryResults.length+' resultados da fonte • não é uma lista completa do município.';
 for(const r of list){const actions=el('div',undefined,'discovery-actions');actions.append(link('Ver fonte OSM','https://www.openstreetmap.org/'+r.id));if(r.website)actions.append(link('Ver site',r.website));actions.append(button(contactFor(r)?'Editar cadastro':'Cadastrar empresa',()=>addDiscovery(r)));
 const c=contactFor(r);
 if(c&&eligible(c)){const a=link('Abrir WhatsApp',campaignUrl(c,templates[chooseOpportunity(r)]||templates['Parceria tecnológica']));a.className='discovery-wa';actions.append(a);}else{actions.append(el('small','WhatsApp comercial após autorização registrada.'));}
 row(body,[r.name,r.city,r.web==='Com site'?'Site informado':r.web==='Somente redes sociais'?'Redes sociais informadas':'Site não localizado',r.whatsapp?'Informado na fonte':'Não identificado',actions]);}
 if(!list.length)empty(body,5,'Nenhum resultado para os filtros atuais.');
}
$('filter-web').addEventListener('input',renderDiscovery);
$('discovery-search').addEventListener('click',async()=>{
 if(!data||discoveryAbort)return;
 const city=field('discovery-city')||field('filter-city').replace(/\s*[-/]\s*[A-Z]{2}$/i,'').trim(),uf=field('discovery-uf'),segment=field('filter-segment'),limit=Number(field('discovery-limit'));
 if(Date.now()-lastDiscovery<30000){$('discovery-status').textContent='Aguarde 30 segundos entre consultas à fonte pública.';return;}
 if(!city){$('discovery-status').textContent='Informe o município.';return;}
 lastDiscovery=Date.now();const seq=++discoverySeq,ctrl=new AbortController();discoveryAbort=ctrl;$('discovery-search').disabled=true;$('discovery-status').textContent='Validando município no IBGE...';discoveryResults=[];renderDiscovery();const timeout=setTimeout(()=>ctrl.abort(),45000);
 try{
  const municipality=await resolveMunicipality(city,uf,ctrl.signal);if(seq!==discoverySeq||!data)return;
  $('discovery-city').value=municipality.name;
  $('discovery-status').textContent='Consultando '+municipality.name+' - '+uf+' (IBGE '+municipality.id+')...';
  const query=buildDiscoveryQuery(municipality.name,uf,segment,limit,municipality.id);
  const endpoint='https://overpass.private.coffee/api/interpreter?data='+encodeURIComponent(query);
  const response=await fetch(endpoint,{signal:ctrl.signal,referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Overpass: HTTP '+response.status+(response.status===429?' — limite de consultas. Aguarde antes de repetir.':''));
  const result=await response.json();if(seq!==discoverySeq||!data)return;
  if(result.remark)throw Error('Overpass: consulta incompleta ou tempo limite atingido.');
  if(!Array.isArray(result.elements))throw Error('Overpass: resposta inválida.');
  discoveryResults=projectDiscovery(result.elements,municipality.name,uf,segment);renderDiscovery();
  $('discovery-status').textContent=discoveryResults.length?'Consulta concluída. Confira os registros antes de cadastrar.':'A consulta retornou zero registros. O segmento ou o limite municipal pode não estar mapeado na fonte; isso não significa que não existam empresas.';
 }catch(e){if(seq===discoverySeq&&data){const msg=e.name==='AbortError'?'Tempo limite de conexão (45 s).':e instanceof TypeError?'Falha de rede ou bloqueio CORS; consulte o console (F12).':String(e.message||'Erro desconhecido').slice(0,200);$('discovery-status').textContent=msg+' Se persistir, utilize a pesquisa externa no Google Maps.';}}
 finally{clearTimeout(timeout);if(seq===discoverySeq){discoveryAbort=null;$('discovery-search').disabled=false;}}
});

function stats(d){return {clients:d.clients.length,production:d.sites.filter(s=>s.status==='Em desenvolvimento').length,live:d.sites.filter(s=>s.status==='Publicado').length,monthly:d.sites.filter(s=>s.status==='Publicado').reduce((a,s)=>a+s.monthly,0),paid:d.sites.reduce((a,s)=>a+s.paid,0),consent:d.clients.filter(eligible).length};}
function render(){if(!data)return;const m=stats(data);$('stat-clients').textContent=m.clients;$('stat-production').textContent=m.production;$('stat-live').textContent=m.live;$('stat-monthly').textContent=money(m.monthly);$('dash-sales').textContent='Desenvolvimento recebido (lançado): '+money(m.paid);$('dash-consent').textContent=m.consent+' contato(s) autorizado(s) para campanhas.';const recent=$('dash-sites');recent.replaceChildren();data.sites.slice(-4).reverse().forEach(s=>recent.append(el('p',s.name+' · '+s.status)));if(!data.sites.length)recent.append(el('p','Nenhum projeto cadastrado.','muted'));renderClients();renderSites();renderCampaign();renderProspects();renderDiscovery();}
$('export-btn').addEventListener('click',()=>{try{const blob=new Blob([JSON.stringify(stored(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='orvysion-cofre-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{status('Falha ao exportar.');}});
$('restore-btn').addEventListener('click',()=>$('restore-file').click());$('restore-file').addEventListener('change',async()=>{const f=$('restore-file').files[0];if(!f||working)return;try{if(f.size>12000000)throw Error();const v=JSON.parse(await f.text());if(!validEnvelope(v))throw Error();if(localStorage.getItem(KEY)){ $('lock-status').textContent='Já existe um cofre neste navegador. Exporte o backup e use outro perfil para restaurar sem sobrescrever.';return;}localStorage.setItem(KEY,JSON.stringify(v));lockScreen();$('lock-status').textContent='Backup importado. Use a senha original para abrir.';}catch{$('lock-status').textContent='Arquivo de backup inválido.';}finally{$('restore-file').value='';}});
if(!window.isSecureContext||!crypto.subtle){$('lock-status').textContent='O cofre exige uma conexão HTTPS e navegador moderno.';$('unlock-btn').disabled=true;}else{try{lockScreen();}catch{$('lock-status').textContent='Armazenamento local bloqueado pelo navegador.';$('unlock-btn').disabled=true;}}
})();