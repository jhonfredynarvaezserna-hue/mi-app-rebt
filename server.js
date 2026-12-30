import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB = fs.realpathSync(DIR);
try {
  for (const linea of fs.readFileSync(path.join(DIR,'.env'),'utf8').split(/\r?\n/)) {
    const m=linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if(m && !Object.hasOwn(process.env,m[1])) process.env[m[1]]=m[2].replace(/^["']|["']$/g,'');
  }
} catch(e) { if(e.code!=='ENOENT') console.warn('J.F: no se pudo leer .env.'); }
const PORT=Number(process.env.PORT||8080);
if(!Number.isInteger(PORT)||PORT<1||PORT>65535) throw new Error('PORT no válido.');

const TIPOS={
 '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
 '.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.ico':'image/x-icon','.cad':'application/octet-stream','.pdf':'application/pdf',
 '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.wav':'audio/wav'
};
const RUTAS_API=Object.freeze({
 '/api/chat':'chat.js','/api/precios':'precios.js','/api/licencia':'licencia.js','/api/chat-cliente':'chat-cliente.js','/api/generar-knx':'generar-knx.js','/api/correcciones':'correcciones.js'
});
const MAX_BODY=128*1024;
const json=(res,status,obj)=>{if(res.writableEnded)return;res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(obj));};
const error=(res,status,code,message)=>json(res,status,{code,error:message});

async function api(req,res,nombre) {
  const archivo=path.join(DIR,'api',nombre);
  if(!fs.existsSync(archivo))return error(res,404,'NOT_FOUND','Ruta API no instalada.');
  if(!['POST','OPTIONS'].includes(req.method)){res.setHeader('Allow','POST, OPTIONS');return error(res,405,'METHOD','Método no permitido.');}
  const length=Number(req.headers['content-length']||0);
  if(length>MAX_BODY){req.resume();return error(res,413,'PAYLOAD_TOO_LARGE','Solicitud demasiado grande.');}
  const chunks=[];let total=0;
  try {
    for await(const trozo of req){
      total+=trozo.length;
      if(total>MAX_BODY){error(res,413,'PAYLOAD_TOO_LARGE','Solicitud demasiado grande.');break;}
      chunks.push(trozo);
    }
    if(res.writableEnded)return;
    const raw=Buffer.concat(chunks).toString('utf8');
    req.body=raw?JSON.parse(raw):{};
    if(!req.body||typeof req.body!=='object'||Array.isArray(req.body))return error(res,400,'INVALID_JSON','Solicitud incorrecta.');
  } catch(e) { if(!res.writableEnded)error(res,400,'INVALID_JSON','Solicitud incorrecta.');return; }
  res.status=codigo=>{res.statusCode=codigo;return res;};
  res.json=obj=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(obj));return res;};
  const {default:handler}=await import(pathToFileURL(archivo).href);
  if(typeof handler!=='function')return error(res,500,'CONFIG','Ruta API mal configurada.');
  await handler(req,res);
  if(!res.writableEnded)return error(res,500,'EMPTY_HANDLER','La ruta no ha devuelto respuesta.');
}

// Conservar recursos de la app; bloquear archivos privados y copias de mantenimiento del proyecto.
const privateFolders=new Set(['api','node_modules','android','ios','backup','backups','img-archivo-antiguo','test','tests','coverage','scripts','output','upload','docs']);
const privateFiles=new Set(['server.js','package.json','package-lock.json','vercel.json','capacitor.config.json','capacitor.config.js','capacitor.config.ts','tsconfig.json','credentials.json','secrets.json']);
function publicPath(file){
 const rel=path.relative(WEB,file);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))return false;
 const parts=rel.split(path.sep).map(p=>p.toLowerCase());
 return !parts.some(p=>p.startsWith('.')||privateFolders.has(p)||/(?:^|[._-])(backup|copia|secret|credentials|private|clave|keys?)(?:[._-]|$)/i.test(p))&&!privateFiles.has(parts.at(-1))&&Object.hasOwn(TIPOS,path.extname(file).toLowerCase());
}
const srv=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  try {
    const url=new URL(req.url,'http://localhost');
    if(Object.hasOwn(RUTAS_API,url.pathname))return await api(req,res,RUTAS_API[url.pathname]);
    if(url.pathname.startsWith('/api/'))return error(res,404,'NOT_FOUND','Ruta API no encontrada.');
    if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');res.statusCode=405;return res.end('Método no permitido');}
    let ruta;
    try{ruta=decodeURIComponent(url.pathname);}catch{res.statusCode=400;return res.end('Ruta incorrecta');}
    if(ruta==='/' )ruta='/index.html';
    if(ruta.includes('\\')||ruta.includes('\0')){res.statusCode=400;return res.end('Ruta incorrecta');}
    const archivo=path.resolve(WEB,'.'+ruta);
    if(!publicPath(archivo)||!fs.existsSync(archivo)){res.statusCode=404;return res.end('No encontrado');}
    const real=fs.realpathSync(archivo);
    if(!publicPath(real)||!fs.statSync(real).isFile()){res.statusCode=404;return res.end('No encontrado');}
    res.setHeader('Content-Type',TIPOS[path.extname(real).toLowerCase()]);
    if(req.method==='HEAD')return res.end();
    const stream=fs.createReadStream(real);stream.on('error',()=>{if(!res.headersSent)res.statusCode=500;res.end();});res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch(e){
    console.error('J.F: error de servidor:',e?.name||'Error');if(!res.headersSent)error(res,500,'SERVER_ERROR','Error interno');else if(!res.writableEnded)res.end();
  }
});
srv.requestTimeout=30000;srv.headersTimeout=15000;
srv.listen(PORT,'127.0.0.1',()=>{
  console.log('J.F 3.0 listo en http://127.0.0.1:'+PORT);
  console.log('HTML:',path.join(WEB,'index.html'));
  for(const [ruta,nombre] of Object.entries(RUTAS_API))if(fs.existsSync(path.join(DIR,'api',nombre)))console.log(ruta+': habilitada');
});
