import { pixelViewport } from '../../js/pixel-viewport.js';
import { champions, portraitUrl, statLabels } from './roster.js';

const stage = document.querySelector('#stage');
const screen = document.createElement('canvas');
const ctx = screen.getContext('2d');
const viewport = pixelViewport(document.querySelector('#display'), stage, screen);
const summons = document.querySelector('#summons').textContent;

async function load(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function start() {
  const [stone, king, surround, font, portraits] = await Promise.all([
    load('../stone.png'), load('king.png'), load('../surround.png'),
    fetch('../../assets/fonts/atlas-eight.json').then(response => response.json()),
    Promise.all(champions.map(c => load(portraitUrl(c))))
  ]);

  function width(text) {
    return Array.from(text).reduce((w, c) => w + (font[c] || font['?'])[0].length + 1, -1);
  }
  function text(value, x, y, color, centered = false) {
    value = String(value);
    if (centered) x -= Math.floor(width(value) / 2);
    for (const c of value) {
      const rows = font[c] || font['?'];
      for (const [offset, ink] of [[1, '#00180c'], [0, color]]) {
        ctx.fillStyle = ink;
        rows.forEach((row, dy) => {
          for (let dx = 0; dx < row.length; dx++) {
            if (row[dx] === '#') ctx.fillRect(x + dx - offset, y + dy + offset, 1, 1);
          }
        });
      }
      x += rows[0].length + 1;
    }
  }
  const links = champions.map(champion => {
    const link = document.createElement('a');
    link.title = champion.name;
    link.href = '../?champion=' + encodeURIComponent(champion.id);
    link.textContent = [champion.name, ...statLabels.map((s, j) => s + ' ' + champion.stats[j])].join(', ');
    document.querySelector('nav').append(link);
    for (const type of ['focus', 'blur', 'pointerenter', 'pointerleave']) {
      link.addEventListener(type, draw);
    }
    return link;
  });

  function draw() {
    const tall = screen.width === 200;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (tall) {
      ctx.translate(200, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.drawImage(stone, 0, 0);
    ctx.restore();
    const kingX = tall ? 12 : 112;
    ctx.fillStyle = '#000';
    ctx.fillRect(kingX - 1, 0, 178, 121);
    ctx.drawImage(king, kingX, 0);
    if (!tall) ctx.drawImage(surround, 11, 12, 85, 93, 11, 12, 85, 93);
    const lines = [];
    for (const word of summons.split(' ')) {
      const last = lines.length - 1;
      if (last >= 0 && width(lines[last] + ' ' + word) <= (tall ? 184 : 90)) lines[last] += ' ' + word;
      else lines.push(word);
    }
    lines.forEach((line, i) => text(line, 8, (tall ? 126 : 38) + 10*i, '#fff'));
    const green = '#48bf28';
    if (!tall) statLabels.forEach((s, j) => text(s + ':', 35, 173 + 8*j, green));
    champions.forEach((champion, i) => {
      const cx = tall ? 50 + 100*(i % 2) : Math.round(110 + i*58);
      const y = tall ? 152 + 84*Math.floor(i / 2) : 124;
      const x = cx - 18;
      ctx.fillStyle = '#492420';
      ctx.fillRect(x, y, 38, 39);
      ctx.fillStyle = '#a26910';
      ctx.fillRect(x, y, 37, 38);
      ctx.fillStyle = links[i].matches(':hover, :focus-visible') ? '#fff08b' : '#e3a234';
      ctx.fillRect(x, y, 36, 37);
      ctx.fillStyle = '#000';
      ctx.fillRect(x + 2, y + 2, 34, 34);
      ctx.drawImage(portraits[i], x + 3, y + 3, 32, 32);
      text(champion.label ?? champion.name, cx, y + 39, '#e7cb38', true);
      statLabels.forEach((s, j) => {
        if (tall) text(s + ':', cx - 35, y + 51 + j*9, green);
        text(champion.stats[j], tall ? cx + 25 : cx, (tall ? y + 51 + j*9 : 175 + j*8), green, true);
      });
      viewport.place(links[i], tall ? cx - 43 : cx - 24, y, tall ? 86 : 48, tall ? 78 : 48);
    });
    viewport.present();
  }
  function resize() { viewport.fit(); draw(); }
  resize();
  viewport.observe(resize);
}
start().catch(() => { stage.textContent = 'The character selection could not load. Reload to try again.'; });
