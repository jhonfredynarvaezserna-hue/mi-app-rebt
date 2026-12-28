
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  fileURLToPath,
  pathToFileURL
} from 'node:url';

const DIR = path.dirname(
  fileURLToPath(import.meta.url)
);

// Cargar la versión actual de la app
const WEB = DIR;

const PORT = Number(process.env.PORT || 8080);

// Cargar variables de entorno
try {
  for (const linea of fs.readFileSync(
    path.join(DIR, '.env'), 'utf8'
  ).split(/\r?\n/)) {

    const m = linea.match(
      /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/
    );

    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }

  }
} catch (e) {
  // Sin archivo .env
}

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.cad': 'application/octet-stream',
  '.pdf': 'application/pdf'
};

const RUTAS_API = {
  '/api/chat': 'chat.js',
  '/api/precios': 'precios.js'
};

async function api(req, res, nombre) {

  let datos = '';

  for await (const trozo of req) {
    datos += trozo;
  }

  try {
    req.body = datos ? JSON.parse(datos) : {};
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');

    return res.end(JSON.stringify({
      error: 'Solicitud incorrecta'
    }));
  }

  res.status = (codigo) => {
    res.statusCode = codigo;
    return res;
  };

  res.json = (objeto) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(objeto));
  };

  const { default: handler } = await import(
    pathToFileURL(
      path.join(DIR, 'api', nombre)
    ).href
  );

  await handler(req, res);
}

http.createServer(async (req, res) => {

  try {

    const url = new URL(
      req.url,
      'http://localhost'
    );

    // Evitar caché HTTP antigua en pruebas locales
    res.setHeader('Cache-Control', 'no-store');

    if (Object.hasOwn(RUTAS_API, url.pathname)) {

      return await api(
        req,
        res,
        RUTAS_API[url.pathname]
      );

    }

    let ruta = decodeURIComponent(url.pathname);

    if (ruta === '/') {
      ruta = '/index.html';
    }

    const archivo = path.join(WEB, ruta);
    const rel = path.relative(WEB, archivo);

    const privado =
      rel.startsWith('..') ||
      rel.split(path.sep).some(
        p => p.startsWith('.') || p === 'node_modules'
      ) ||
      rel.startsWith('api') ||
      [
        'server.js',
        'package.json',
        'package-lock.json'
      ].includes(rel);

    if (
      privado ||
      !fs.existsSync(archivo) ||
      fs.statSync(archivo).isDirectory()
    ) {
      res.statusCode = 404;
      return res.end('No encontrado');
    }

    res.setHeader(
      'Content-Type',
      TIPOS[path.extname(archivo).toLowerCase()] ||
      'application/octet-stream'
    );

    fs.createReadStream(archivo).pipe(res);

  } catch (e) {

    console.error(e);

    if (!res.headersSent) {
      res.statusCode = 500;
    }

    res.end('Error interno');

  }

}).listen(PORT, '127.0.0.1', () => {

  console.log(`J.F listo en http://127.0.0.1:${PORT}`);
  console.log('HTML:', path.join(WEB, 'index.html'));
  console.log('Elena: ruta habilitada');
  console.log('Comparador de precios: ruta habilitada');

});
