/* Yuna.ai — assistente comercial local da Orvysion. Sem API, cookies ou armazenamento persistente. */
(() => {
'use strict';
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w\s.,$]/g,' ').replace(/\s+/g,' ').trim();
const plans = {
 essential:{name:'Site Essencial',price:'150,00',monthly:'49,99',entry:'75,00',balance:'75,00',detail:'Uma página profissional, responsiva, com WhatsApp, redes sociais, formulário e SEO básico.'},
 digital:{name:'Site Digital + Automação',price:'249,99',monthly:'49,99',entry:'100,00',balance:'149,99',detail:'Site pessoal, blog simples ou site para pequeno negócio, com chatbot básico e automação de atendimento.'},
 premium:{name:'Empresarial Premium',price:'499,99',monthly:'79,99',entry:'200,00',balance:'299,99',detail:'Até seis páginas, chatbot personalizado, automação, catálogo e captação de clientes.'},
 store:{name:'Loja Virtual',price:'999,99',monthly:'79,99',entry:'400,00',balance:'599,99',detail:'Catálogo, carrinho, pagamentos, painel administrativo, pedidos, estoque básico e chatbot.'}
};
const fresh = () => ({plan:null,goal:null,segment:null,budget:null,awaiting:false,last:null});
let state=fresh();
const CONTACT_EMAIL='orvysionstore@gmail.com';
const CONTACT_INSTAGRAM='https://www.instagram.com/orvysiontech/';
function contactReply(message,kind='contact'){state.last=kind;state.awaiting=false;return message;}
const hit=(t,r)=>r.test(t);
const choose=t=> {
 if(hit(t,/\b(999|1000|e commerce|ecommerce|loja virtual|carrinho|checkout|vender online|vender pela internet|vendas online|receber pedidos|comprar pelo site|vender produtos|comprar online|pagamento no site|loja online)\b/))return 'store';
 if(hit(t,/\b(499|500|premium|empresarial|institucional completo|varias paginas|6 paginas|seis paginas|catalogo completo)\b/))return 'premium';
 if(hit(t,/\b(249|250|digital|blog|chatbot|automacao|robo de atendimento|site pessoal)\b/))return 'digital';
 if(hit(t,/\b(150|essencial|landing page|pagina unica|site simples|portifolio|portfolio|basico|apenas apresentar|so apresentar)\b/))return 'essential';
 return null;
};
function describe(id){
 const p=plans[id];return p.name+' — R$ '+p.price+' de desenvolvimento + R$ '+p.monthly+'/mês. '+p.detail+' Entrada de R$ '+p.entry+' e saldo de R$ '+p.balance+' na entrega ou a combinar.';
}
function answer(raw){
 state.last=null;
 const t=normalize(raw); const isBudget=/\b(orcamento|ate|tenho|posso pagar|meu limite)\b/.test(t); const explicit=choose(isBudget?t.replace(/(?:orcamento|ate|tenho|posso pagar|meu limite)\s*(?:de\s*)?(?:r\$\s*)?\d{2,5}(?:[.,]\d{1,2})?/g,''):t); const previous=state.plan;
 if(!t)return 'Pode me contar um pouco mais sobre o que você precisa?';
 if(hit(t,/\b(recomecar|reiniciar|novo assunto|limpar conversa)\b/)){state=fresh();return 'Claro! Vamos começar novamente. Você precisa de um site, loja virtual, automação, sistema ou suporte técnico?';}
 if(hit(t,/\b(agendar|agendamento|marcar|visita|visitar|reuniao|presencial|atendimento presencial|ir ate|ir ai)\b/)&&!hit(t,/\b(debito|cartao|pagamento presencial|visitas ao site)\b/)){
  return contactReply('Claro! Nossa equipe pode verificar a disponibilidade de uma visita ou reunião. Entre em contato pelos canais abaixo e informe o serviço desejado, a cidade e o melhor dia ou horário para você. O agendamento será confirmado pela equipe.','visit');
 }
 if(hit(t,/\b(equipe|time comercial|setor comercial|humano|atendente|vendedor|falar com alguem|falar com voces|conversar com voces|encaminhar|transferir|contato|telefone|numero de voces|instagram|e mail|email|whats ?app|wpp|zap|what ?zap|contratar|fechar negocio|quero fechar|quero comprar)\b/)&&(!hit(t,/\b(chatbot|automacao|site para|botao|integracao|integrar|formulario|receber pedidos|receber contatos|pelo whatsapp|via whatsapp|no whatsapp|so whatsapp)\b/)||hit(t,/\b(equipe|atendente|vendedor|encaminhar|transferir|telefone|instagram|email|e mail|falar com|conversar com|contato de voces)\b/))){
  return contactReply('Claro! Você pode conversar diretamente com nossa equipe pelos canais abaixo. '+(state.plan?'Já deixei seu interesse no plano '+plans[state.plan].name+' preparado para facilitar o atendimento.':'Estamos à disposição para ajudar você.'));
 }
 if(hit(t,/\b(ia de verdade|inteligencia artificial generativa|voce e uma ia|chatgpt|como voce funciona|quem e voce|quem voce e)\b/))return 'Sou a Yuna.ai, assistente virtual da Orvysion. Nesta versão, uso regras de atendimento e o contexto desta conversa, não uma IA generativa. Posso explicar planos e recomendar serviços, e a equipe humana ajuda nas dúvidas específicas.';
 if(hit(t,/\b(senha|cpf|numero do cartao|codigo de seguranca|cvv|chave api)\b/))return 'Por segurança, não envie senhas, documentos, dados de cartão ou chaves de API neste chat. Para pagamentos, solicite uma cobrança oficial com nossa equipe.';
 if(hit(t,/\b(obrigado|obrigada|valeu|agradeco)\b/)&&t.length<45)return 'Por nada! Se quiser comparar os planos ou falar com a nossa equipe, estou por aqui.';
 if(hit(t,/^(oi|ola|opa|bom dia|boa tarde|boa noite|tudo bem)[!., ]*$/))return 'Olá! Tudo bem? Sou a Yuna.ai, assistente da Orvysion. Você quer criar um site, vender online, automatizar atendimento ou resolver um problema de tecnologia?';
 if(explicit)state.plan=explicit;
 const budget=t.match(/(?:orcamento|ate|tenho|posso pagar|meu limite)\s*(?:de\s*)?(?:r\$\s*)?(\d{2,5})(?:[.,]\d{1,2})?/);
 if(budget)state.budget=Number(budget[1]);
 const sector=t.match(/\b(barbearia|salao|clinica|dentista|restaurante|pizzaria|lanchonete|imobiliaria|advogado|academia|pet shop|petshop|mecanica|oficina|loja de roupas|loja de calcados|fotografo|estetica|contabilidade|consultorio|igreja)\b/);
 if(sector)state.segment=sector[1];
 if(hit(t,/\b(pagamento|pix|boleto|cartao|credito|debito|parcelar|parcelado|parcelamento|bandeiras|picpay)\b/)&&!hit(t,/\b(pagamento no site|integrar pagamento|integracao de pagamento|checkout)\b/)){
  state.last='payment';
  return (state.plan?'No plano '+plans[state.plan].name+', a entrada é R$ '+plans[state.plan].entry+' e o saldo é R$ '+plans[state.plan].balance+'. ':'')+'As cobranças são feitas via PicPay Empresas: Pix, crédito à vista ou parcelado conforme condições, boleto, saldo PicPay e pré-pago conforme disponibilidade. Débito presencial sob consulta. A equipe confirma taxas e parcelas antes da contratação.';
 }
 if(hit(t,/\b(entrada|sinal|restante|saldo|quanto para comecar)\b/)){
  state.last='entry';
  return state.plan?'Para iniciar o plano '+plans[state.plan].name+', o sinal é R$ '+plans[state.plan].entry+'. O restante, R$ '+plans[state.plan].balance+', pode ser pago na entrega ou conforme acordo prévio.':'As entradas são: Essencial R$ 75,00; Digital R$ 100,00; Premium R$ 200,00; Loja Virtual R$ 400,00. Qual plano você tem em mente?';
 }
 if(hit(t,/\b(mensal|mensalidade|hospedagem|manutencao do site|dominio|backup|ssl|suporte mensal|recorrente)\b/)){
  state.last='monthly';
  return (state.plan?'O plano '+plans[state.plan].name+' tem mensalidade de R$ '+plans[state.plan].monthly+'. ':'Essencial e Digital custam R$ 49,99/mês; Premium e Loja Virtual, R$ 79,99/mês. ')+'Inclui hospedagem, SSL, manutenção, backups, segurança, suporte e pequenos ajustes dentro do escopo. A mensalidade começa após a publicação. Domínio, APIs pagas, consumo de IA e novas funcionalidades são negociados separadamente.';
 }
 if(hit(t,/\b(prazo|demora|dias|quanto tempo|entrega)\b/)&&!explicit)return 'O prazo depende das funcionalidades, do conteúdo que você enviar e da disponibilidade da equipe. Antes da contratação, confirmamos escopo, preço e prazo. Posso ajudar você a escolher o plano primeiro?';
 if(hit(t,/\b(formatacao|formatar|notebook|computador|ssd|memoria ram|placa de video|pc gamer|montar (?:um )?pc|montagem de pc|impressora|upgrade|conserto|manutencao de pc)\b/)){
  state.goal='Suporte de informática';state.plan=null;return 'Também trabalhamos com montagem, diagnóstico, manutenção e upgrades de computadores. Qual é o modelo do equipamento e o problema que você está enfrentando? Não envie senhas. A equipe pode avaliar o orçamento pelo WhatsApp.';
 }
 if(hit(t,/\b(sistema|dashboard|software|licenca|erp|crm|aplicativo|integracao personalizada)\b/)&&!explicit){
  state.goal='Sistema ou integração sob medida';state.plan=null;return 'Podemos avaliar um sistema ou integração sob medida. Você quer gerenciar estoque, clientes, atendimentos ou automatizar uma tarefa? Esses projetos precisam de orçamento personalizado.';
 }
 if(hit(t,/\b(comparar|todos os planos|tabela|quais planos|quais os valores|precos dos sites)\b/)||(/^(precos?|valores?|planos?)$/.test(t)))return Object.keys(plans).map(k=>plans[k].name+': R$ '+plans[k].price+' + R$ '+plans[k].monthly+'/mês.').join('\n')+'\nVocê quer apresentar serviços ou vender diretamente no site?';
 if(explicit){state.awaiting=false;state.goal='Desenvolvimento de site';state.last='recommendation';return (previous===explicit?'Esse é o plano: ':'Minha sugestão é: ')+describe(explicit)+' Quer saber sobre pagamento ou conversar com nossa equipe?';}
 if(hit(t,/\b(quanto custa|qual o valor|qual o preco|quanto fica|valor|preco)\b/)&&state.plan)return describe(state.plan);
 if(hit(t,/\b(vender|vendas|produtos|loja|pedidos)\b/)&&!state.plan&&!state.awaiting){
  state.goal='Vendas';state.awaiting=true;return 'Você quer receber compras e pagamentos diretamente pelo site, ou apenas mostrar produtos e receber pedidos pelo WhatsApp? Isso ajuda a escolher entre um catálogo e uma loja virtual.';
 }
 if(state.awaiting&&hit(t,/\b(whatsapp|mostrar|apresentar|divulgar|catalogo|nao preciso|so contato)\b/)){const id=state.goal==='Vendas'||hit(t,/\b(catalogo|produtos)\b/)?'premium':'essential';state.plan=id;state.awaiting=false;return 'Para apresentar informações e encaminhar contatos, minha sugestão é: '+describe(id)+' Se quiser chatbot e automação, podemos comparar com o plano Digital.';}
 if(state.awaiting&&hit(t,/\b(diretamente|pagar|comprar|checkout|no site|carrinho)\b/)){state.plan='store';state.awaiting=false;return 'Nesse caso, recomendo: '+describe('store');}
 if(sector){state.goal='Site para '+state.segment;state.awaiting=true;return 'Para '+state.segment+', um site com informações claras, botão de WhatsApp e captação de contatos pode ajudar. Você precisa apenas apresentar serviços, receber contatos automaticamente ou vender e receber pagamentos pelo site?';}
 if(state.budget!==null){const b=state.budget;if(b<150)return 'Nosso desenvolvimento começa em R$ 150,00, com entrada de R$ 75,00. Podemos conversar sobre condições de pagamento.';const id=b<249.99?'essential':b<499.99?'digital':b<999.99?'premium':'store';state.plan=id;return 'Dentro desse orçamento, podemos avaliar o '+describe(id)+' A escolha depende do que você precisa que o site faça.';}
 if(hit(t,/\b(site|pagina|empresa|negocio|servicos|recomenda|indicacao|qual melhor|preciso de ajuda)\b/)){state.awaiting=true;return 'Posso te orientar! Você quer um site para apresentar sua empresa, um site com atendimento automatizado, um site empresarial mais completo ou uma loja virtual para vender online?';}
 if(hit(t,/\b(sim|quero|pode|ok|certo|beleza)\b/)&&t.length<30)return state.plan?'Ótimo! Você prefere tirar dúvidas sobre entrada, mensalidade ou falar com nossa equipe para contratar o '+plans[state.plan].name+'?':'Ótimo! Me conte qual é seu objetivo: divulgar serviços, receber contatos ou vender online?';
 return contactReply('Essa dúvida precisa de uma orientação mais específica. Nossa equipe pode ajudar você diretamente pelos canais abaixo. Se preferir continuar aqui, também posso orientar sobre os planos e pagamentos.','fallback');
}
const root=document.querySelector('#yuna-widget');if(!root)return;
const toggle=root.querySelector('#yuna-toggle'),panel=root.querySelector('#yuna-panel'),close=root.querySelector('#yuna-close'),log=root.querySelector('#yuna-log'),form=root.querySelector('#yuna-form'),input=root.querySelector('#yuna-input'),handoff=root.querySelector('#yuna-handoff'),reset=root.querySelector('#yuna-reset');
function bubble(message,user=false){const d=document.createElement('div');d.className='yuna-bubble '+(user?'yuna-user':'yuna-agent');d.textContent=message;log.append(d);log.scrollTop=log.scrollHeight;}
function updateHandoff(){const lines=['Olá, Orvysion! Conversei com a Yuna.ai e gostaria de atendimento.'];if(state.plan)lines.push('Plano de interesse: '+plans[state.plan].name+' — R$ '+plans[state.plan].price+' + R$ '+plans[state.plan].monthly+'/mês.');if(state.goal)lines.push('Objetivo: '+state.goal);if(state.segment)lines.push('Segmento: '+state.segment);if(state.last==='visit')lines.push('Gostaria de verificar a disponibilidade de uma visita presencial ou reunião.');handoff.href='https://wa.me/5534992413197?text='+encodeURIComponent(lines.join('\n'));}
function showContacts(){
 const card=document.createElement('div');card.className='yuna-contact-card';const title=document.createElement('strong');title.textContent='Canais oficiais da Orvysion';card.append(title);
 const items=[['WhatsApp: (34) 99241-3197',handoff.href],['E-mail: '+CONTACT_EMAIL,'mailto:'+CONTACT_EMAIL],['Instagram: @orvysiontech',CONTACT_INSTAGRAM]];
 items.forEach(([label,url])=>{const a=document.createElement('a');a.textContent=label;a.href=url;if(!url.startsWith('mailto:')){a.target='_blank';a.rel='noopener noreferrer';}card.append(a);});log.append(card);log.scrollTop=log.scrollHeight;
}
// A short, length-sensitive pause makes the exchange easier to follow.
let pendingTimer=null, typingNode=null, busy=false;
const sendButton=form.querySelector('button[type="submit"]');
const shortcuts=Array.from(root.querySelectorAll('[data-yuna-query]'));
function setBusy(value){
 busy=value;sendButton.disabled=value;shortcuts.forEach(button=>button.disabled=value);
}
function stopTyping(){
 if(pendingTimer!==null){window.clearTimeout(pendingTimer);pendingTimer=null;}
 if(typingNode){typingNode.remove();typingNode=null;}
 setBusy(false);
}
function showTyping(){
 const indicator=document.createElement('div');indicator.className='yuna-bubble yuna-agent yuna-typing';
 indicator.setAttribute('role','status');
 const dots=document.createElement('span');dots.className='yuna-typing-dots';dots.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++)dots.append(document.createElement('span'));
 const label=document.createElement('span');label.className='yuna-typing-label';label.textContent='Yuna.ai está digitando...';
 indicator.append(dots,label);log.append(indicator);typingNode=indicator;log.scrollTop=log.scrollHeight;
}
function responseDelay(message){return Math.min(3800,Math.max(1000,650+message.length*6+Math.random()*350));}
function submit(value){
 const raw=value.trim().slice(0,500);if(!raw||busy)return;
 bubble(raw,true);input.value='';setBusy(true);
 const reply=answer(raw);const needsContacts=['contact','visit','fallback'].includes(state.last);
 showTyping();
 pendingTimer=window.setTimeout(()=>{
  stopTyping();bubble(reply);updateHandoff();if(needsContacts)showContacts();
 },responseDelay(reply));
}
function setOpen(open,focus=true){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));root.classList.toggle('yuna-open',open);if(focus)(open?input:toggle).focus();if(open)log.scrollTop=log.scrollHeight;}
toggle.addEventListener('click',()=>setOpen(panel.hidden));close.addEventListener('click',()=>setOpen(false));
form.addEventListener('submit',e=>{e.preventDefault();submit(input.value);});
root.querySelectorAll('[data-yuna-query]').forEach(b=>b.addEventListener('click',()=>submit(b.dataset.yunaQuery)));
reset.addEventListener('click',()=>{stopTyping();input.value='';state=fresh();log.replaceChildren();bubble('Olá! Sou a Yuna.ai, assistente virtual da Orvysion. Me conte o que você precisa e vou ajudar a escolher a melhor solução.');updateHandoff();input.focus();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)setOpen(false);});
bubble('Olá! Sou a Yuna.ai, assistente virtual da Orvysion. Me conte o que você precisa e vou ajudar a escolher a melhor solução.');
updateHandoff();
})();