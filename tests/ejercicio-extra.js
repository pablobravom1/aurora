// Prueba la identidad y el duplicado al agregar un ejercicio extra.
// No toca la base. Corre con: node tests/ejercicio-extra.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const context = { window: { STCAkadiaBanco: [] }, console };
vm.createContext(context);
for (const n of [0, 1, 2, 3, 4]) {
  vm.runInContext(fs.readFileSync(path.join(root, `stc-banco-akadia-${n}.js`), 'utf8'), context);
}
vm.runInContext(fs.readFileSync(path.join(root, 'ejercicio-extra.js'), 'utf8'), context);

const banco = context.window.STCAkadiaBanco;
const indice = context.crearIndiceEjercicios(banco);
const id = (nombre) => context.identidadEjercicioAgregado(nombre, indice);
const dup = (ya, nombre) => context.ejercicioExtraDuplicado(ya, nombre, indice);

let fallos = 0;
function ok(cond, msg) {
  if (!cond) {
    fallos++;
    console.error('FALLO:', msg);
  }
}

const banca = id('press banca');
const inclinado = id('press banca inclinado');
const militar = id('press militar');
const solo = id('press');
const soloMay = id('Press');
const pres = id('PRES');

ok(banca && banca.nombre === 'Press banca', 'press banca guarda el nombre completo del banco, no "Press"');
ok(banca && banca.clave === 'id:press-banca', 'press banca usa el id exacto');
ok(inclinado && inclinado.nombre === 'press banca inclinado', 'press banca inclinado se conserva entero');
ok(inclinado && inclinado.nombre !== 'Press' && inclinado.nombre !== 'Press banca', 'inclinado no se recorta ni se pega a press banca');
ok(inclinado && inclinado.clave !== banca.clave, 'press banca inclinado no es el mismo que press banca');
ok(militar && militar.nombre === 'Press militar con barra', 'press militar es alias exacto y muestra el nombre completo');
ok(militar && militar.clave === 'id:press-militar-barra', 'press militar usa su propio id');
ok(militar.clave !== banca.clave && militar.clave !== inclinado.clave, 'press militar convive con los otros');
ok(solo && solo.nombre === 'press' && solo.clave === 'nombre:press', 'press solo no lo captura el catálogo');
ok(solo.clave !== banca.clave && solo.clave !== militar.clave && solo.clave !== inclinado.clave, 'press solo convive con los demás');
ok(soloMay.clave === solo.clave, 'Press y press son el mismo ejercicio suelto');
ok(pres && pres.nombre === 'PRES' && pres.clave === 'nombre:pres', 'PRES suelto se guarda tal cual, no como Press banca');
ok(pres.clave !== banca.clave && pres.clave !== solo.clave && pres.clave !== militar.clave && pres.clave !== inclinado.clave, 'PRES convive con Press, Press banca y el resto');

ok(id('PRESS BANCA').clave === banca.clave, 'mayúsculas no crean otro press banca');
ok(id('  Press   banca  ').clave === banca.clave, 'espacios de más no crean otro press banca');
ok(id('press de banca').clave === banca.clave && id('press de banca').nombre === 'Press banca', 'el alias exacto usa el nombre completo');
ok(id('bench press').nombre === 'Press banca', 'bench press es el mismo press banca');
ok(id('Press banca en Smith').clave !== banca.clave && id('Press banca en Smith').nombre === 'Press banca en Smith', 'un press banca más largo no se traga por prefijo');

const primero = banco.find(item => context.normalizeExerciseName(item.name).split(' ')[0] === 'press');
ok(primero && primero.name !== solo.nombre, 'el primer press del catálogo no se lleva la palabra suelta');
ok(id('press').clave !== id(primero.name).clave, 'buscar por la primera palabra no elige el primer resultado');
ok(id('pres').clave !== banca.clave, 'el texto del buscador "pres" no elige Press banca por prefijo');

let puestos = [];
for (const texto of ['press banca', 'press banca inclinado', 'press militar', 'Press', 'PRES']) {
  const decision = dup(puestos, texto);
  ok(!decision.duplicado && decision.identidad, 'se puede agregar ' + texto);
  puestos.push(decision.identidad.nombre);
}
ok(new Set(puestos).size === 5, 'los cinco quedan guardados distintos: ' + puestos.join(' | '));
ok(!puestos.some((n, i) => i < 3 && (n === 'Press' || n === 'PRES' || n === 'pres')), 'ningún press compuesto se guardó como Press o PRES: ' + puestos.join(' | '));

ok(dup(puestos, 'Press banca').duplicado, 'repetir press banca es duplicado');
ok(dup(puestos, 'bench press').duplicado, 'el alias bench press también es duplicado de press banca');
ok(dup(puestos, 'press banca inclinado').duplicado, 'repetir el inclinado escrito es duplicado');
ok(dup(puestos, 'PRES').duplicado, 'repetir PRES es duplicado');
ok(dup(puestos, 'pres').duplicado, 'pres y PRES son el mismo texto suelto');
ok(!dup(puestos, 'press militar con mancuernas').duplicado, 'otro press militar distinto no es duplicado');
ok(!dup(puestos, 'Press francés').duplicado, 'press francés no es duplicado de los anteriores');
ok(!dup(puestos, 'Press inclinado con barra').duplicado, 'el press inclinado del banco no choca con "press banca inclinado" ni con press banca');
ok(dup(['Press'], 'press').duplicado, 'un Press ya guardado (dato viejo) solo choca con otro press solo');
ok(!dup(['Press'], 'Press banca').duplicado, 'un Press viejo no bloquea Press banca');
ok(!dup(['PRES'], 'Press banca').duplicado, 'un PRES viejo no bloquea Press banca');
ok(!dup(['PRES'], 'Press militar').duplicado, 'un PRES viejo no bloquea Press militar');
ok(!dup(['Press banca'], 'Press banca inclinado').duplicado, 'Press banca no bloquea Press banca inclinado');
ok(!dup(['Press banca'], 'Press militar').duplicado, 'Press banca no bloquea Press militar');

function atributo(html, nombre) {
  const marca = nombre + '=';
  const i = html.indexOf(marca);
  if (i < 0) throw new Error('sin atributo ' + nombre);
  let j = i + marca.length;
  const q = html[j];
  if (q !== '"' && q !== "'") throw new Error('atributo sin comillas en ' + nombre);
  j++;
  let out = '';
  const entidades = { '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#39;': "'" };
  while (j < html.length && html[j] !== q) {
    if (html[j] === '&') {
      const fin = html.indexOf(';', j);
      const ent = html.slice(j, fin + 1);
      out += Object.prototype.hasOwnProperty.call(entidades, ent) ? entidades[ent] : ent;
      j = fin + 1;
    } else {
      out += html[j++];
    }
  }
  return out;
}

for (const nombre of ['Press banca', 'Press banca inclinado', 'Press militar con barra', "Captain's chair"]) {
  const js = context.exerciseBankJsArg(nombre);
  const html = `<button type="button" onclick="selectSimpleExercise('session-exercise',${js},event)"></button>`;
  const onclick = atributo(html, 'onclick');
  let recibido = null;
  const fn = new Function('selectSimpleExercise', 'event', onclick);
  fn((prefix, name) => { recibido = { prefix, name }; }, null);
  ok(recibido && recibido.name === nombre, 'el botón del banco entrega el nombre completo: ' + JSON.stringify(recibido && recibido.name));
}

const boton = `<button type="button" class="exercise-bank-option" ${context.attrsBotonElegirEjercicio('session-exercise', 'Press banca inclinado')}></button>`;
ok(atributo(boton, 'data-ejercicio-nombre') === 'Press banca inclinado', 'el atributo del listado conserva el nombre completo');

// El HTML que arma el banco al tocar un ejercicio, aunque el buscador diga "pres".
const delBanco = ['Press banca', 'Press inclinado con barra', 'Press militar con barra', 'Press banca en Smith', 'Press francés'];
const tocados = [];
for (const nombre of delBanco) {
  const item = banco.find(entry => entry.name === nombre);
  ok(!!item, 'el banco tiene ' + nombre);
  const search = [item.name, ...(item.aliases || []), item.group].join(' ');
  const html = `<div class="exercise-bank-option-row" data-simple-search="${context.escapeAttr(search)}"><button type="button" class="exercise-bank-option" ${context.attrsBotonElegirEjercicio('session-exercise', item.name)}></button></div>`;
  const elegido = atributo(html, 'data-ejercicio-nombre');
  ok(elegido === item.name, 'al tocar, el HTML entrega el nombre completo y no "pres": ' + JSON.stringify(elegido));
  ok(elegido !== 'pres' && elegido !== 'PRES' && elegido !== 'Press', 'no se queda en el texto del buscador: ' + nombre);
  const guardado = id(elegido);
  ok(guardado && guardado.nombre === item.name && guardado.clave === 'id:' + item.id, 'tocar ' + nombre + ' guarda ese ejercicio');
  tocados.push(guardado.nombre);
}
ok(new Set(tocados).size === delBanco.length, 'cada toque del banco guarda un ejercicio distinto: ' + tocados.join(' | '));

let enElDia = [];
function sumar(texto) {
  const decision = dup(enElDia, texto);
  if (!decision.duplicado && decision.identidad) enElDia.push(decision.identidad.nombre);
  return decision;
}
const bancaHtml = `<button type="button" ${context.attrsBotonElegirEjercicio('session-exercise', 'Press banca')}></button>`;
const inclinadoHtml = `<button type="button" ${context.attrsBotonElegirEjercicio('session-exercise', 'Press inclinado con barra')}></button>`;
const militarHtml = `<button type="button" ${context.attrsBotonElegirEjercicio('session-exercise', 'Press militar con barra')}></button>`;
ok(!sumar(atributo(bancaHtml, 'data-ejercicio-nombre')).duplicado, 'tocar Press banca con el buscador en "pres" lo agrega');
ok(enElDia[0] === 'Press banca', 'quedó Press banca y no PRES');
ok(!sumar(atributo(inclinadoHtml, 'data-ejercicio-nombre')).duplicado, 'tocar el inclinado no es duplicado de Press banca');
ok(!sumar(atributo(militarHtml, 'data-ejercicio-nombre')).duplicado, 'tocar Press militar no es duplicado');
ok(!sumar('Press banca inclinado').duplicado, 'escribir Press banca inclinado convive con los del banco');
ok(!sumar('Press').duplicado, 'un Press suelto convive');
ok(!sumar('PRES').duplicado, 'un PRES suelto convive');
ok(sumar('Press banca').duplicado, 'tocar otra vez Press banca avisa duplicado');
ok(sumar('bench press').duplicado, 'el alias bench press avisa duplicado de Press banca');
ok(sumar('press militar').duplicado, 'el alias press militar avisa duplicado');
ok(enElDia.join(' | ') === 'Press banca | Press inclinado con barra | Press militar con barra | Press banca inclinado | Press | PRES', 'el día queda con los seis nombres completos: ' + enElDia.join(' | '));

const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const iExtra = indexHtml.indexOf('src="ejercicio-extra.js"');
const iApp = indexHtml.indexOf('src="app.js"');
ok(iExtra > 0 && iApp > iExtra, 'index.html carga ejercicio-extra.js antes de app.js');
ok(indexHtml.includes('src="asistente-online.js"'), 'se conserva el script del asistente online');
ok(sw.includes('./ejercicio-extra.js'), 'el service worker precachea ejercicio-extra.js');
ok(sw.includes('./asistente-online.js'), 'el service worker sigue incluyendo asistente-online.js');
ok(/CACHE_NAME = 'stc-v30-ejercicio-extra'/.test(sw), 'la caché de la PWA cambia de nombre para forzar la descarga');
ok(!sw.includes('stc-v29-asistente-protocolos'), 'no queda el nombre de caché anterior');
ok(app.includes('attrsBotonElegirEjercicio(prefix, item.name)'), 'el banco del entrenamiento usa el botón con el nombre completo');
ok(app.includes("getAttribute('data-ejercicio-nombre')"), 'el clic lee el atributo completo');
ok(!/onclick="selectSimpleExercise\(/.test(app), 'el banco simple ya no parte el nombre en un onclick');
ok(!app.includes('escapeHtml(JSON.stringify'), 'app.js ya no mete el nombre entre comillas dobles');
ok(app.includes('ejercicioExtraDuplicado'), 'agregar ejercicio extra usa la detección de duplicados');
ok(app.includes('identidadEjercicioAgregado'), 'el nombre guardado sale de la identidad del banco');
ok(app.includes('crearIndiceEjercicios'), 'el índice del banco es el de coincidencia exacta');

if (fallos) {
  console.error(fallos + ' fallo(s)');
  process.exit(1);
}
console.log('ok: press banca, press banca inclinado, press militar, press solo, PRES y duplicado real');
