import { studio } from './studio.js';
import { limits, defaultConfig } from './car.js';
import { initialFleet, models, paints, generate, families, reference } from './fleet.js';

const $ = (id) => document.getElementById(id);
const paths = {
  studio: 'M4 5h16v10H4zM12 15v6m-5 0h10M7 8h10',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  dusk: 'M2 17h20M6 20h12M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m16-2-2 2',
  moon: 'M20.5 14A9 9 0 0 1 10 3 9.2 9.2 0 1 0 20.5 14Z',
  expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  hide: 'M3 4l18 16M10 5a10 10 0 0 1 11 7l-3 4M6 7a14 14 0 0 0-4 5c4 7 9 8 15 5M10 10a3 3 0 0 0 4 4',
  spin: 'M8 7C5 7 2 9 2 12s5 5 10 5 10-2 10-5-4-5-9-5m3-3-3 3 3 3M10 14l3 3-3 3',
  home: 'M3 11a9 9 0 1 1 2.4 7M3 5v6h6',
  settings: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  close: 'M6 6l12 12M6 18 18 6',
  down: 'M6 9l6 6 6-6',
  shuffle:
    'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.4-1.5 4.5-3M14 9c1-2 2.4-3 4-3h3m-3-3 3 3-3 3',
  mouse: 'M5.5 9a6.5 6.5 0 0 1 13 0v6a6.5 6.5 0 0 1-13 0ZM12 7v3',
  plus: 'M5 12h14M12 5v14',
};
function icon(key) {
  return (
    '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' +
    paths[key] +
    '"/></svg>'
  );
}
document.querySelectorAll('i[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
const pad = (n) => String(n).padStart(2, '0');
const press = (el, on) => el.setAttribute('aria-pressed', on);
let cars = initialFleet(),
  originals = structuredClone(cars),
  index = 0,
  viewer,
  inLot = false,
  queued;
const pending = new Set();
function thumbnails() {
  if (inLot || !pending.size) return;
  const i = pending.values().next().value;
  pending.delete(i);
  viewer.thumbnail(cars[i], $('fleet').children[i].querySelector('canvas'));
  if (pending.size) queued = requestAnimationFrame(thumbnails);
}
function redraw(indices) {
  indices.forEach((i) => pending.add(i));
  cancelAnimationFrame(queued);
  queued = requestAnimationFrame(thumbnails);
}
function updateText() {
  const car = cars[index];
  const { name, body, make, year, length, fullName = name } = models[car.type];
  $('name').textContent = name;
  $('name').title = make + ' ' + fullName;
  $('home').title = '恢复视角 · 1–8 环车机位' + (car.type === 'porsche' ? ' · 9 / 0 大灯特写' : '');
  $('make').textContent = make + '  /  ' + year;
  for (const rear of [false, true]) {
    const ref = $(rear ? 'rearRef' : 'reference');
    ref.href = reference(car.type, rear);
    ref.title = make + ' ' + fullName + ' · ' + year + ' · ' + (rear ? '后侧' : '前侧') + ' GT7 对照图';
  }
  const stock = defaultConfig(car.type);
  const customized = Object.keys(stock).some((k) => car[k] !== stock[k]);
  $('make').textContent += customized ? '  /  改装' : '';
  $('restore').hidden = $('family').value === 'stock';
  $('factory').hidden = !customized;
  const mm = (n) => Math.round(n * 1000);
  const dims = [length + mm(car.wheelbase) - mm(stock.wheelbase), mm(car.width), mm(car.height)];
  $('specs').title = '长 × 宽 × 高（毫米）';
  $('specs').innerHTML =
    '<span>' +
    body +
    '</span><span>轴距 ' +
    (car.wheelbase * 1000).toFixed() +
    ' mm</span><span>' +
    dims.join(' × ') +
    ' mm</span>';
  $('count').textContent = pad(index + 1) + ' / ' + pad(cars.length);
  document.querySelectorAll('.swatch').forEach((b) => press(b, b.dataset.color === car.color));
  $('custom').classList.toggle('selected', !paints.includes(car.color));
  $('paint').value = car.color;
  for (const key of Object.keys(limits)) {
    if (limits[key][1] !== 1) {
      const span = { wheelbase: 0.245, width: 0.115, height: 0.131, radius: 0.042 }[key];
      $(key).min = Math.max(limits[key][0], stock[key] - span).toFixed(3);
      $(key).max = Math.min(limits[key][1], stock[key] + span).toFixed(3);
      $(key).step = 0.001;
    }
    $(key).value = car[key];
    $(key + 'Out').textContent =
      limits[key][1] === 1 ? Math.round(car[key] * 100) + '%' : mm(car[key]) + ' mm';
  }
  $('options')
    .querySelectorAll('button')
    .forEach((b) => press(b, car[b.dataset.key] === b.value));
  $('stripe').checked = car.stripe;
}
function select(i, reset = false) {
  cancelAnimationFrame(editFrame);
  if (pending.size && !reset) redraw([]);
  remesh = false;
  index = i;
  [...$('fleet').children].forEach((b, j) => press(b, j === index));
  updateText();
  viewer.show(cars[index], reset);
}
let editFrame = 0,
  remesh = false;
function change(key, value) {
  cars[index][key] = value;
  updateText();
  pending.add(index);
  cancelAnimationFrame(editFrame);
  remesh ||= !['gloss', 'metallic', 'color'].includes(key);
  editFrame = requestAnimationFrame(() => {
    if (remesh) viewer.show(cars[index]);
    else viewer.repaint();
    remesh = false;
    redraw([index]);
  });
}
function batch(first = 0) {
  pending.clear();
  originals = structuredClone(cars);
  const slots = cars.map((car, i) => {
    const button = document.createElement('button');
    button.className = 'thumb';
    button.innerHTML =
      '<canvas width="368" height="160"></canvas><span>' + models[car.type].name + '</span>';
    const { name, body, make, year, fullName = name } = models[car.type];
    button.title = make + ' ' + fullName + ' · ' + year + ' · ' + body;
    button.onclick = () => select(i);
    return button;
  });
  $('fleet').replaceChildren(...slots);
  select(first, true);
  redraw(cars.map((_, i) => i));
}
function setup() {
  for (const [i, color] of paints.entries()) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.style.setProperty('--paint', color);
    b.dataset.color = color;
    b.title = ['柑橘橙', '竞速红', '蜂蜜黄', '松石绿', '海湾蓝', '金属银', '石墨黑', '丁香紫'][i];
    b.setAttribute('aria-label', b.title);
    b.onclick = () => change('color', color);
    $('colors').append(b);
  }
  $('colors').insertAdjacentHTML(
    'beforeend',
    '<label id="custom" title="自选车漆">' +
      icon('plus') +
      '<input id="paint" type="color" aria-label="自选车漆"></label>',
  );
  $('paint').oninput = (e) => change('color', e.target.value);
  for (const [key, label] of Object.entries({
    gloss: '光泽度',
    metallic: '金属度',
    wheelbase: '轴距',
    width: '车宽',
    height: '车高',
    radius: '轮胎半径',
  })) {
    const [min, max] = limits[key];
    const row = document.createElement('label');
    row.innerHTML =
      label +
      '<input id="' +
      key +
      '" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="0.01"><output id="' +
      key +
      'Out"></output>';
    $('sliders').append(row);
    $(key).oninput = (e) => change(key, +e.target.value);
  }
  for (const [key, title, values] of [
    ['kit', '套件', { street: '经典', sport: '运动', trail: '越野' }],
    ['style', '轮毂', { star: '五辐', mesh: '密辐', disc: '涡轮' }],
    ['face', '前灯', { twin: '双圆', round: '圆形', square: '方形', slim: '窄条' }],
    ['roofColor', '车顶', { body: '同色', ivory: '米白', black: '黑色' }],
  ]) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = title + '<div class="group" role="group" aria-label="' + title + '"></div>';
    for (const [value, name] of Object.entries(values)) {
      const b = document.createElement('button');
      b.textContent = name;
      b.value = value;
      b.dataset.key = key;
      b.onclick = () => change(key, value);
      row.lastChild.append(b);
    }
    $('options').append(row);
  }
  $('stripe').onchange = (e) => change('stripe', e.target.checked);
  $('factory').onclick = () => {
    cars[index] = defaultConfig(cars[index].type);
    select(index);
    redraw([index]);
  };
  $('restore').onclick = () => {
    cars[index] = { ...originals[index] };
    select(index);
    redraw([index]);
  };
  const settings = (open) => {
    if (!open && $('settings').contains(document.activeElement)) $('edit').focus();
    $('settings').hidden = !open;
    $('edit').setAttribute('aria-expanded', open);
    document.body.classList.toggle('editing', open);
  };
  function focusView(on) {
    settings(false);
    if (on) document.activeElement.blur();
    document.body.classList.toggle('immersive', on);
  }
  $('focusView').onclick = () => focusView(true);
  $('exitView').onclick = () => focusView(false);
  $('view').ondblclick = () => focusView(!document.body.classList.contains('immersive'));
  $('edit').onclick = () => settings($('settings').hidden);
  $('close').onclick = () => settings(false);
  for (const [value, [title]] of Object.entries(families)) $('family').add(new Option(title, value));
  const generateBatch = () => {
    if ($('family').value === 'stock') $('family').value = 'mix';
    cars = generate($('family').value);
    batch();
  };
  $('shuffle').onclick = generateBatch;
  $('family').onchange = () => {
    if ($('family').value === 'stock') {
      cars = initialFleet();
      batch();
    } else generateBatch();
  };
  function rotate(on) {
    press($('spin'), on);
    viewer.rotate(on);
  }
  $('home').onclick = () => {
    rotate(false);
    viewer.reset();
  };
  $('spin').onclick = () => rotate($('spin').getAttribute('aria-pressed') !== 'true');
  $('view').addEventListener('pointerdown', () => rotate(false));
  $('lights')
    .querySelectorAll('button')
    .forEach(
      (b) =>
        (b.onclick = () => {
          $('lights')
            .querySelectorAll('button')
            .forEach((other) => press(other, b === other));
          document.body.dataset.light = b.dataset.mode;
          viewer.light(b.dataset.mode);
          if (!inLot) redraw(cars.map((_, i) => i));
        }),
    );
  for (const rear of [false, true]) {
    $(rear ? 'rearRef' : 'reference').onclick = () => {
      rotate(false);
      const day = cars[index].type === 'porsche' && !rear;
      if (document.body.dataset.light !== (day ? 'day' : 'studio'))
        document.querySelector(day ? '[data-mode=day]' : '[data-mode=studio]').click();
      viewer.reset(rear);
    };
  }
  if (!document.fullscreenEnabled) $('expand').hidden = true;
  $('expand').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.onfullscreenchange = () => {
    const name = document.fullscreenElement ? '退出全屏' : '全屏';
    $('expand').title = name;
    $('expand').setAttribute('aria-label', name);
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      focusView(false);
      return;
    }
    if (e.target.matches('input,select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key.toLowerCase() === 'h') focusView(!document.body.classList.contains('immersive'));
    if (!inLot && cars[index].type === 'porsche' && /^[90]$/.test(e.key)) {
      rotate(false);
      viewer.reset(false, e.key === '9' ? 9 : 10);
    }
    if (!inLot && /^[1-8]$/.test(e.key)) {
      rotate(false);
      viewer.reset(false, Number(e.key));
    }
    if (!inLot && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      select((index + (e.key === 'ArrowLeft' ? -1 : 1) + cars.length) % cars.length);
      if (e.target.closest('#fleet')) $('fleet').children[index].focus();
    }
  });
  function openPreset() {
    focusView(false);
    rotate(false);
    cancelAnimationFrame(queued);
    cancelAnimationFrame(editFrame);
    pending.clear();
    inLot = !location.hash || location.hash === '#100';
    document.body.classList.toggle('lot', inLot);
    document.querySelector('[data-mode=studio]').lastChild.textContent = inLot ? '柔光' : '暗棚';
    document.querySelector('[data-mode=day]').lastChild.textContent = inLot ? '晴天' : '亮棚';
    $(inLot ? 'lotMode' : 'studioMode').setAttribute('aria-current', 'page');
    $(inLot ? 'studioMode' : 'lotMode').removeAttribute('aria-current');
    if (inLot) {
      viewer.enterLot();
      return;
    }
    viewer.exitLot();
    $('loading').hidden = true;
    if (location.hash === '#studio' && $('fleet').children.length) {
      select(index, true);
      redraw(cars.map((_, i) => i));
      return;
    }
    cars = initialFleet();
    const photo = /^#(porsche|coupe)-([1-8])$/.exec(location.hash);
    const detail = location.hash === '#headlight';
    const silver = location.hash === '#silver' || detail;
    const type = photo ? photo[1] : silver ? 'porsche' : location.hash.slice(1);
    $('family').value = 'stock';
    const daylight = photo ? type === 'coupe' || photo[2] === '1' : silver;
    document.querySelector(daylight ? '[data-mode=day]' : '[data-mode=studio]').click();
    batch(
      Math.max(
        0,
        cars.findIndex((c) => c.type === type),
      ),
    );
    if (detail) viewer.reset(false, 9);
    if (photo) {
      focusView(true);
      viewer.reset(false, Number(photo[2]));
    }
  }
  window.addEventListener('hashchange', openPreset);
  openPreset();
}
try {
  viewer = studio($('view'));
  setup();
} catch (error) {
  console.error(error);
  $('loading').textContent = '无法启动 3D 预览。请在支持 WebGL 2 的浏览器中开启硬件加速后刷新。';
}
