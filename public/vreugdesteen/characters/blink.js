// The median of three independent uniform samples follows Beta(2, 2).
function blinkInterval() {
  const samples = [Math.random(), Math.random(), Math.random()];
  samples.sort((a, b) => a - b);
  return 2000 + samples[1] * 1000;
}

export async function loadPortrait(champion, {withSurprise = false} = {}) {
  async function load(file) {
    const image = new Image();
    image.src = new URL(file, import.meta.url);
    await image.decode();
    return image;
  }
  const [open, closed, surprised] = await Promise.all([
    load(champion.portrait),
    load(champion.blink),
    withSurprise ? load(champion.surprised) : null
  ]);
  return {
    blinking: false,
    nextBlinkInterval() {
      // At 2.5 seconds per blink, 336 chances average 14 minutes, plus the pause itself.
      if (champion.occasionallyForgetsToBlink && Math.random() < 1 / 336) {
        return 30_000 + Math.random() * 60_000;
      }
      return blinkInterval();
    },
    draw(ctx, x, y, showSurprise = false) {
      ctx.drawImage(showSurprise ? surprised : open, x, y);
      if (this.blinking && !showSurprise) ctx.drawImage(closed, x, y);
    }
  };
}

export function animatePortraits(portraits, draw) {
  if (!portraits.length) {
    draw();
    return;
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hold = 120;
  const timers = new Map();

  function schedule(portrait, delay) {
    timers.set(portrait, setTimeout(() => {
      portrait.blinking = !portrait.blinking;
      draw();
      schedule(portrait, portrait.blinking ? hold : portrait.nextBlinkInterval() - hold);
    }, delay));
  }

  function reset() {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    for (const portrait of portraits) {
      portrait.blinking = false;
      if (!document.hidden && !reducedMotion.matches) schedule(portrait, blinkInterval());
    }
    draw();
  }
  document.addEventListener('visibilitychange', reset);
  reducedMotion.addEventListener('change', reset);
  reset();
}
