import { pixelViewport } from '../js/pixel-viewport.js';

import { champions } from './characters/roster.js';

import { animatePortraits, loadPortrait } from './characters/blink.js';

const screen = document.createElement('canvas');
const ctx = screen.getContext('2d', {alpha: false});
const stage = document.querySelector('#stage');
const viewport = pixelViewport(document.querySelector('#display'), stage, screen);
const buttons = Array.from(stage.querySelectorAll('button'));

async function image(name) {
  const asset = new Image();
  asset.src = './' + name + '.png';
  await asset.decode();
  return asset;
}

async function start() {
  const [stone, frame, instruments] = await Promise.all([image('stone'), image('surround'), image('instruments')]);
  const selector = document.querySelector('#champion');
  const selected = champions.find(c => c.id === new URLSearchParams(location.search).get('champion'));
  const portrait = selected && await loadPortrait(selected);
  if (selected) {
    selector.textContent = selected.name + ' — choose a champion';
  }
  const hallway = document.querySelector('#hallway');
  let gesture = null;
  let feedbackTimer;
  let pressed = null;

  function panel(sx, sy, w, h, x = sx, y = sy, zoom = 1) {
    ctx.drawImage(frame, sx, sy, w, h, x, y, w * zoom, h * zoom);
  }

  function drawHallway(x, y, width, height) {
    // Add light to the stone already under the rim, retaining its pixel pattern.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgb(31, 24, 20)';
    ctx.fillRect(x - 3, y - 3, 2, height + 6);
    ctx.fillRect(x - 1, y + height + 1, width + 4, 2);
    ctx.fillStyle = 'rgb(16, 13, 12)';
    ctx.fillRect(x - 1, y - 3, width + 4, 2);
    ctx.fillRect(x + width + 1, y - 1, 2, height + 2);
    ctx.restore();
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 1, y - 1, width + 2, height + 2);
    ctx.drawImage(frame, 112, 0, 176, 120, x, y, width, height);
  }

  function engraving() {
    // Incised lines leave the grain visible through the face of the tablet.
    for (const [offset, color] of [[1, 'rgba(175,138,104,.56)'], [0, 'rgba(46,28,22,.68)']]) {
      ctx.fillStyle = color;
      function line(x, y, dx, dy, length) {
        for (let i = 0; i < length; i++) ctx.fillRect(x + dx*i, y + dy*i + offset, 1, 1);
      }
      for (const inset of [0, 3, 6]) {
        const x = 13 + inset, y = 23 + inset, size = 81 - 2*inset;
        line(x, y, 1, 0, size);
        line(x, y + size - 1, 1, 0, size);
        ctx.fillRect(x + offset, y, 1, size);
        ctx.fillRect(x + size - 1 + offset, y, 1, size);
      }
      for (const sign of [-1, 1]) {
        line(53, 55, sign, 1, 9);
        line(53, 71, sign, -1, 9);
      }
    }
  }

  function drawPortraitInventory() {
    const y = screen.height - 21;
    const filledWidth = 84; // Left arrow and three occupied slots.
    const rightArrowX = screen.width - 22;
    panel(85, 179, filledWidth, 21, 0, y);
    const emptyWidth = rightArrowX - filledWidth;
    const slots = Math.ceil(emptyWidth / 21);
    for (let i = 0; i < slots; i++) {
      const start = Math.round(i * emptyWidth / slots);
      const end = Math.round((i + 1) * emptyWidth / slots);
      panel(169 + (i % 6) * 21, 179, end - start, 21, filledWidth + start, y);
    }
    panel(295, 179, 22, 21, rightArrowX, y);
  }

  function draw() {
    const tall = screen.width === 200;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (tall) {
      ctx.translate(screen.width, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.drawImage(stone, 0, 0);
    ctx.restore();

    const hallwayWidth = tall ? screen.width : 176;
    const hallwayHeight = Math.round(hallwayWidth * 120 / 176);
    const hallwayY = tall ? 36 : 0;
    drawHallway(tall ? 0 : 112, hallwayY, hallwayWidth, hallwayHeight);
    if (tall) {
      const statusY = hallwayY + hallwayHeight + 2; // Same two-row seam as landscape.
      panel(83, 122, screen.width - 2, 21, 0, statusY);
      panel(316, 122, 2, 21, screen.width - 2, statusY);
      panel(167, 143, 66, 35, 67, 205);
      drawPortraitInventory();
    } else {
      engraving();

      panel(83, 122, 235, 21);  // Message strip
      panel(167, 143, 66, 35);  // Portrait and status bars
      panel(11, 179, 43, 21);   // Utility buttons
      panel(85, 179, 232, 21);  // Inventory
    }
    const faceX = tall ? 68 : 168;
    const faceY = tall ? 206 : 144;
    viewport.place(selector, faceX, faceY, 32, 32);
    portrait?.draw(ctx, faceX, faceY);
    if (selector.matches(':focus-visible')) {
      ctx.strokeStyle = '#ffe283';
      ctx.strokeRect(faceX + .5, faceY + .5, 31, 31);
    }
    hallway.hidden = !tall;
    if (tall) viewport.place(hallway, 0, hallwayY, hallwayWidth, hallwayHeight);
    for (let i = 0; i < 4; i++) {
      const instrumentX = tall ? 12 + i * 50 : 291;
      const instrumentY = tall ? 6 : [0, 29, 54, 96][i];
      ctx.drawImage(instruments, i * 26, 0, 26, 24, instrumentX, instrumentY, 26, 24);
    }
    const x = tall ? 68 : 11;
    const y = tall ? 250 : 131;
    panel(11, 131, 64, 37, x, y);
    buttons.forEach((button, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = x + col * 21;
      const by = y + row * 19;
      const w = (col === 2 ? 22 : 21);
      const h = (row === 0 ? 19 : 18);
      viewport.place(button, bx, by, w, h);
      if (button === pressed) {
        ctx.fillStyle = 'rgba(20, 10, 4, .42)';
        ctx.fillRect(bx, by, w, h);
      }
      if (button.matches(':focus-visible')) {
        ctx.strokeStyle = '#ffe283';
        ctx.strokeRect(bx + .5, by + .5, w - 1, h - 1);
      }
    });
    viewport.present();
  }

  hallway.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    hallway.setPointerCapture(event.pointerId);
    gesture = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  hallway.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < hallway.clientWidth * .08) return;
    const index = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 4);
    pressed = buttons[index];
    draw();
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(release, 160);
  });
  hallway.addEventListener('lostpointercapture', () => { gesture = null; });

  function release() {
    clearTimeout(feedbackTimer);
    pressed = null;
    draw();
  }
  for (const button of buttons) {
    button.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      clearTimeout(feedbackTimer);
      pressed = button;
      draw();
    });
    button.addEventListener('keydown', event => {
      if (event.key === ' ' || event.key === 'Enter') {
        pressed = button;
        draw();
      }
    });
    button.addEventListener('keyup', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('focus', draw);
    button.addEventListener('blur', () => {
      if (pressed === button) pressed = null;
      draw();
    });
  }
  window.addEventListener('blur', release);
  function resize() {
    gesture = null;
    viewport.fit();
    draw();
  }
  selector.addEventListener('focus', draw);
  selector.addEventListener('blur', draw);
  viewport.fit();
  animatePortraits(portrait ? [portrait] : [], draw);
  viewport.observe(resize);
}

start().catch(() => { stage.textContent = 'Vreugdesteen could not load. Reload to try again.'; });
