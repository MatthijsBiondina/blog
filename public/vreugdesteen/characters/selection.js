import { createButtonFaceGenerator } from '../../js/button-face.js';
import { pixelViewport } from '../../js/pixel-viewport.js';
import { champions, statLabels } from './roster.js';

import { animatePortraits, loadPortrait } from './blink.js';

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
  const [stone, king, surround, font, paper, exit, portraits] = await Promise.all([
    load('../stone.png'), load('king.png'), load('../surround.png'),
    fetch('../../assets/fonts/atlas-eight.json').then(response => response.json()),
    load('../../assets/images/parchment.png'), load('../../assets/images/exit.png'),
    Promise.all(champions.map(champion => loadPortrait(champion, {withSurprise: true})))
  ]);

  const buttonFace = createButtonFaceGenerator(exit);
  const nav = document.querySelector('nav');
  const panel = document.querySelector('#audience');
  const pitch = document.querySelector('#pitch');
  const accept = document.querySelector('#accept');
  const decline = document.querySelector('#decline');
  let selected = null;

  function width(text) {
    return Array.from(text).reduce((w, c) => w + (font[c] || font['?'])[0].length + 1, -1);
  }
  function text(value, x, y, color, centered = false, shadow = true) {
    value = String(value);
    if (centered) x -= Math.floor(width(value) / 2);
    for (const c of value) {
      const rows = font[c] || font['?'];
      for (const [offset, ink] of (shadow ? [[1, '#00180c'], [0, color]] : [[0, color]])) {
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
    const link = document.createElement('button');
    link.setAttribute('aria-haspopup', 'dialog');
    link.title = champion.name;
    link.addEventListener('click', () => {
      selected = champions.indexOf(champion);
      pitch.textContent = champion.pitch || ('You may call me ' + champion.label + '.');
      accept.href = '../?champion=' + encodeURIComponent(champion.id);
      panel.hidden = false;
      nav.hidden = true;
      accept.focus();
      draw();
    });
    link.textContent = [champion.name, ...statLabels.map((s, j) => s + ' ' + champion.stats[j])].join(', ');
    nav.append(link);
    for (const type of ['focus', 'blur', 'pointerenter', 'pointerleave']) {
      link.addEventListener(type, draw);
    }
    return link;
  });

  let surprised = false;

  function dismiss() {
    const trigger = links[selected];
    selected = null;
    panel.hidden = true;
    nav.hidden = false;
    trigger.focus();
    draw();
  }
  decline.addEventListener('click', dismiss);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
    if (event.key === 'Tab') {
      event.preventDefault();
      (document.activeElement === accept ? decline : accept).focus();
    }
  });
  for (const type of ['focusin', 'focusout', 'pointerdown', 'pointerup', 'pointerleave']) {
    panel.addEventListener(type, draw);
  }

  function wrap(value, maxWidth) {
    const lines = [];
    for (const word of value.trim().split(/\s+/)) {
      const last = lines.length - 1;
      if (last >= 0 && width(lines[last] + ' ' + word) <= maxWidth) lines[last] += ' ' + word;
      else lines.push(word);
    }
    return lines;
  }

  function portrait(i, x, y, highlighted, showSurprise) {
    ctx.fillStyle = '#492420';
    ctx.fillRect(x, y, 38, 39);
    ctx.fillStyle = '#a26910';
    ctx.fillRect(x, y, 37, 38);
    ctx.fillStyle = highlighted ? '#fff08b' : '#e3a234';
    ctx.fillRect(x, y, 36, 37);
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 2, y + 2, 34, 34);
    portraits[i].draw(ctx, x + 3, y + 3, showSurprise);
  }

  function drawAudience(tall) {
    const w = screen.width, h = screen.height;
    const lines = wrap(pitch.textContent, w - 60);
    const top = Math.min(tall ? 150 : 122, h - 42 - lines.length * 10);
    // Keep the parchment grain and all four edges at native scale.
    const bottom = 6, right = 6, body = h-top-bottom;
    for (const [sx, dx, sw] of [[0, 0, w-right], [paper.width-right, w-right, right]]) {
      ctx.drawImage(paper, sx, 0, sw, body, dx, top, sw, body);
      ctx.drawImage(paper, sx, paper.height-bottom, sw, bottom, dx, h-bottom, sw, bottom);
    }
    portrait(selected, 9, top + 5, false, false);
    lines.forEach((line, i) => text(line, 50, top + 5 + i*10, '#633519', false, false));
    text(document.querySelector('#question').textContent, w/2, h-33, '#fff3d4', true);
    for (const [control, fraction] of [[accept, 0.34], [decline, 0.66]]) {
      const x = Math.round(w*fraction) - 20, y = h-20;
      ctx.drawImage(buttonFace(40), x, y, 40, 15);
      text(control.textContent, x+20, y+4, '#e3a234', true);
      viewport.place(control, x, y, 40, 15);
      if (control.matches(':active')) {
        ctx.fillStyle = 'rgba(40,25,12,.25)';
        ctx.fillRect(x, y, 40, 15);
      }
      if (control.matches(':focus-visible')) {
        ctx.strokeStyle = '#ffe283';
        ctx.strokeRect(x-.5, y-.5, 41, 16);
      }
    }
  }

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
    if (selected !== null) {
      drawAudience(tall);
      viewport.present();
      return;
    }
    const lines = wrap(summons, tall ? 184 : 90);
    lines.forEach((line, i) => text(line, 8, (tall ? 126 : 38) + 10*i, '#fff'));
    const green = '#48bf28';
    if (!tall) statLabels.forEach((s, j) => text(s + ':', 35, 173 + 8*j, green));
    champions.forEach((champion, i) => {
      const cx = tall ? 50 + 100*(i % 2) : Math.round(110 + i*58);
      const y = tall ? 152 + 84*Math.floor(i / 2) : 124;
      const x = cx - 18;
      portrait(i, x, y, links[i].matches(':hover, :focus-visible'), surprised);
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
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let surpriseTimer;
  function scheduleSurprise() {
    clearTimeout(surpriseTimer);
    surprised = false;
    draw();
    if (document.hidden || reducedMotion.matches) return;
    surpriseTimer = setTimeout(() => {
      surprised = true;
      draw();
      surpriseTimer = setTimeout(scheduleSurprise, 650);
    }, 13_350 + Math.random() * 2000);
  }
  document.addEventListener('visibilitychange', scheduleSurprise);
  reducedMotion.addEventListener('change', scheduleSurprise);
  viewport.fit();
  animatePortraits(portraits, draw);
  viewport.observe(resize);
  scheduleSurprise();
}
start().catch(() => { stage.textContent = 'The character selection could not load. Reload to try again.'; });
