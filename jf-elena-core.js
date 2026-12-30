/* J.F 3.0 - transporte compartido y ficha de trabajo opcional. */
(function(){
'use strict';
const KEY='jf-elena-work-v1';
const labels={electricidad:'Electricidad',climatizacion:'Climatización',fotovoltaica:'Fotovoltaica',recarga:'Recarga VE',knx:'KNX',ict:'ICT',automatismos:'Automatismos',formacion:'Formación',otro:'Otro'};
const byView={'vista-interiores':'electricidad','vista-electrotecnia':'electricidad','vista-caida':'electricidad','vista-rebt':'electricidad','vista-cuadro3d':'electricidad','vista-clima-jf':'climatizacion','vista-solar':'fotovoltaica','vista-ve':'recarga','vista-knx':'knx','vista-ict':'ict','vista-industrial':'automatismos','vista-lab-jf':'automatismos','vista-vuelta-auto':'automatismos','vista-formacion-jf':'formacion'};
const $=id=>document.getElementById('jfw-'+id);
let active=null,source=null,dirty=false,storageWarning=false;
function validate(x){
 if(!x||!Object.hasOwn(labels,x.servicio)||typeof x.trabajo!=='string'||!x.trabajo.trim()||x.trabajo.length>180||typeof x.datos!=='string'||x.datos.length>1200||(x.margen!==null&&(typeof x.margen!=='number'||!Number.isFinite(x.margen)||x.margen<0||x.margen>95)))throw Error('Completa una descripción y un margen válido (0–95 %).');
 return {servicio:x.servicio,trabajo:x.trabajo.trim(),datos:x.datos.trim(),margen:x.margen};
}
try{const raw=localStorage.getItem(KEY);if(raw)active=validate(JSON.parse(raw));}catch{storageWarning=true;}
function status(message){const s=$('status');if(s)s.textContent=message;}
function viewState(){const s=$('active');if(s)s.textContent=active?'Ficha activa: '+labels[active.servicio]+' · '+active.trabajo:'Sin ficha activa';}
function fill(x){if(!$('service'))return;$('service').value=x?.servicio||source||'otro';$('title').value=x?.trabajo||'';$('data').value=x?.datos||'';$('margin').value=x?.margen==null?'':String(x.margen);}
function read(){const m=$('margin').value;return validate({servicio:$('service').value,trabajo:$('title').value,datos:$('data').value,margen:m===''?null:Number(m)});}
function setActive(persist){
 try{const x=read();
  if(persist){localStorage.setItem(KEY,JSON.stringify(x));storageWarning=false;}
  active=x;dirty=false;viewState();status(persist?'Ficha guardada en este navegador.':'Ficha activa solo en esta sesión. Para conservarla, pulsa Guardar localmente.');
  const send=$('include');if(send)send.checked=false;
 }catch(e){status('No se pudo activar la ficha: '+e.message);}
}
function clear(){
 if(!window.confirm('¿Borrar la ficha activa y su copia guardada?'))return;
 try{localStorage.removeItem(KEY);storageWarning=false;}catch{status('No se pudo borrar el almacenamiento.');return;}
 active=null;dirty=false;fill(null);viewState();$('include').checked=false;status('Ficha borrada.');
}
function attach(){
 if(!$('include')?.checked)return undefined;
 if(dirty)throw Error('La ficha contiene cambios sin activar. Actívala antes de adjuntarla.');
 if(!active)throw Error('No hay ficha activa. Activa una ficha primero o desmarca la casilla.');
 return validate(active);
}
function payload(prompt,opts={}){
 if(typeof prompt!=='string'||!prompt.trim())throw Error('Introduce una consulta.');
 const body={prompt};if(opts.mode)body.modo=opts.mode;
 if(opts.module)body.modulo=opts.module;else if(source)body.modulo=source;
 if(opts.withWork){const context=attach();if(context)body.contexto=context;}
 return body;
}
async function fetchChat(prompt,opts={}){
 const body=payload(prompt,opts);
 return fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(body),signal:opts.signal});
}
async function errorMessage(response){
 const j=await response.json().catch(()=>({}));
 const messages={RATE_LIMIT:'Demasiadas consultas seguidas. Espera un minuto.',GEMINI_QUOTA:'Gemini ha alcanzado un límite de uso. El modo manual sigue disponible.',CONFIG:'Falta configurar la IA en el servidor.',UPSTREAM_CONFIG:'Revisa la configuración del modelo o la clave de Gemini.',MODEL_UNAVAILABLE:'El modelo configurado no está disponible.',GEMINI_UNAVAILABLE:'Elena está temporalmente indisponible. Conserva la consulta.',INVALID_CONTEXT:'Revisa la ficha de trabajo antes de enviarla.'};
 return messages[j.code]||(response.status===429?'Se ha alcanzado un límite de consultas.':typeof j.error==='string'?j.error.slice(0,350):'No se pudo consultar a Elena (HTTP '+response.status+').');
}
function noteModule(view){if(byView[view])source=byView[view];}
function budget(){
 if(dirty||!active){status('Activa una ficha válida antes de pasarla al presupuesto.');return;}
 const desc=document.getElementById('jfpto-descripcion'),margin=document.getElementById('jfpto-margen'),rows=document.getElementById('jfpto-lineas');
 if(!desc||!margin)return status('No se encuentra el editor de presupuesto.');
 const text=labels[active.servicio]+': '+active.trabajo+(active.datos?'\nDatos de trabajo (confirma): '+active.datos:'');
 if(desc.value.trim()||rows?.children.length){if(!window.confirm('¿Sustituir la descripción del presupuesto actual? Las partidas existentes se conservarán; revísalas.'))return;}
 desc.value=text.slice(0,1800);desc.dispatchEvent(new Event('input',{bubbles:true}));
 if(active.margen!==null){margin.value=String(active.margen);margin.dispatchEvent(new Event('input',{bubbles:true}));}
 const ps=document.getElementById('jfpto-estado');if(ps)ps.textContent='Ficha copiada. Revisa las partidas y costes; pulsa Preparar presupuesto con Elena si quieres generar una propuesta.';
 abrirModuloDirecto('vista-precios');document.getElementById('jfpto-panel')?.scrollIntoView();
}
function openWork(service){
 if(dirty&&!window.confirm('¿Descartar cambios sin activar de la ficha?'))return;
 if(active&&active.servicio!==service&&!window.confirm('Tienes una ficha activa. ¿Preparar otra ficha para este módulo? La ficha activa no cambia hasta que pulses Activar.'))return;
 fill(active?.servicio===service?active:{servicio:service,trabajo:'',datos:'',margen:null});dirty=!!active&&active.servicio!==service;
 abrirModuloDirecto('vista-asesor-voz');const d=$('panel');if(d)d.open=true;d?.scrollIntoView();$('title')?.focus();status('Completa y activa la ficha de trabajo; no se enviará automáticamente a Elena.');
}
function init(){
 if(!$('panel'))return;for(const [v,t] of Object.entries(labels)){const o=document.createElement('option');o.value=v;o.textContent=t;$('service').append(o);}
 fill(active);viewState();if(storageWarning)status('No se pudo leer la ficha guardada. No se modificará hasta que guardes voluntariamente otra.');
 for(const k of ['service','title','data','margin'])$(k).addEventListener('input',()=>{dirty=true;$('include').checked=false;status('Cambios sin activar.');});
 $('activate').onclick=()=>setActive(false);$('save').onclick=()=>setActive(true);$('clear').onclick=clear;$('budget').onclick=budget;
 $('include').addEventListener('change',()=>{if(!$('include').checked)return;try{attach();status('La ficha activa se incluirá solo en las consultas de la conversación principal mientras esté marcada esta opción.');}catch(e){$('include').checked=false;status(e.message);}});
 for(const b of document.querySelectorAll('[data-jfw-service]'))b.onclick=()=>openWork(b.dataset.jfwService);
}
window.JFElena={fetchChat,errorMessage,noteModule,payload,validate};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
