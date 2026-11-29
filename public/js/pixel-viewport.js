// Paint at the native game resolution, then fit that frame and its HTML controls together.
export function pixelViewport(display, stage, screen) {
  const output = display.getContext('2d', {alpha: false});
  let scale = 1, left = 0, top = 0;

  function fit() {
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const vw = Math.max(1, Math.round(width * devicePixelRatio));
    const vh = Math.max(1, Math.round(height * devicePixelRatio));
    const w = vh > vw ? 200 : 320;
    const h = vh > vw ? 320 : 200;
    if (screen.width !== w || screen.height !== h) {
      screen.width = w;
      screen.height = h;
    }
    scale = Math.min(vw / w, vh / h);
    left = Math.floor((vw - w * scale) / 2);
    top = Math.floor((vh - h * scale) / 2);
    display.width = vw;
    display.height = vh;
    Object.assign(display.style, {width: width + 'px', height: height + 'px'});
    Object.assign(stage.style, {
      width: w * scale / vw * 100 + '%', height: h * scale / vh * 100 + '%',
      left: left / vw * 100 + '%', top: top / vh * 100 + '%'
    });
  }

  function present() {
    output.imageSmoothingEnabled = false;
    output.fillStyle = '#000';
    output.fillRect(0, 0, display.width, display.height);
    output.drawImage(screen, left, top, screen.width * scale, screen.height * scale);
  }

  function place(control, x, y, w, h) {
    Object.assign(control.style, {
      left: x / screen.width * 100 + '%', top: y / screen.height * 100 + '%',
      width: w / screen.width * 100 + '%', height: h / screen.height * 100 + '%'
    });
  }

  function observe(resize) {
    function watchDensity() {
      matchMedia('(resolution: ' + devicePixelRatio + 'dppx)').addEventListener('change', () => {
        watchDensity();
        resize();
      }, {once: true});
    }
    watchDensity();
    window.addEventListener('resize', resize);
  }
  return {fit, present, place, observe};
}
