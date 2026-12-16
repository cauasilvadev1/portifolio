window.createByteScenes = function (mountActor) {
  let scene = null;

  function cancel() {
    if (!scene) return;
    const previous = scene;
    scene = null;
    previous.animations.forEach(animation => animation.cancel());
    previous.disposeActor?.();
    previous.layer.remove();
    previous.letter?.classList.remove('is-falling');
  }

  async function start(kind, target) {
    if (scene || !target) return false;
    const rect = target.getBoundingClientRect();
    const header = document.querySelector('.site-header').getBoundingClientRect().bottom;
    const fixed = kind === 'clean';
    const originY = fixed ? 0 : window.scrollY;
    const width = document.documentElement.clientWidth;
    const scale = width < 600 ? .42 : .63;
    const layer = document.createElement('div');
    layer.className = fixed ? 'byte-scene is-fixed' : 'byte-scene';
    layer.dataset.scene = kind;
    layer.setAttribute('aria-hidden', 'true');
    if (!fixed) layer.style.height = `${document.documentElement.scrollHeight}px`;
    const current = { layer, animations: [] };
    scene = current;

    function add(className, x, y) {
      const element = document.createElement('div');
      element.className = className;
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      layer.append(element);
      return element;
    }
    async function animate(element, frames, duration) {
      if (scene !== current) throw new DOMException('Cena encerrada', 'AbortError');
      const animation = element.animate(frames, { duration, fill: 'forwards', easing: 'ease-in-out' });
      current.animations.push(animation);
      await animation.finished;
    }

    try {
      const falling = kind === 'letter';
      const straighten = kind === 'straighten';
      const calibrate = kind === 'calibrate';
      const framing = kind === 'frame';
      const wiping = ['clean', 'letter-wipe', 'photo-wipe'].includes(kind);
      const x = Math.min(width - 120 * scale, rect.left + (falling ? 12 : Math.min(rect.width * .45, 130)));
      const screenY = (kind === 'photo-wipe' || kind === 'travel' || framing)
        ? Math.max(header + 32, Math.min(rect.bottom - 28, rect.top + rect.height * .32))
        : rect.top + rect.height / 2;
      const y = screenY + originY;
      const workX = falling ? x + 58 : x;
      const workY = falling ? Math.max(header + 20 + originY, y + 62) : y;
      const portalX = width - 77;
      const portalY = Math.max(header + 5 + originY, Math.min(workY - 62, originY + innerHeight - 122));
      const portal = add('byte-portal', portalX, portalY);
      const actor = add('byte-actor', 0, 0);
      const spark = add('byte-spark', x - 14, y - 30);
      spark.textContent = kind === 'rest' ? 'z Z' : '✦';
      spark.style.opacity = '0';
      portal.style.opacity = '0';
      actor.style.opacity = '0';

      const pose = (px, py, tilt = 0) =>
        `translate(${px}px, ${py}px) scale(-${scale}, ${scale}) rotate(${tilt}deg)`;
      const home = pose(portalX + 32 + 90 * scale, portalY + 5);
      const at = (px, py, tilt) => pose(px + 153 * scale, py - 100 * scale, tilt);
      const work = at(workX, workY, 5);
      const fit = at(x, y, -5);
      let piece;
      let dirt;
      if (falling || straighten) {
        piece = add('byte-letter', rect.left, rect.top + originY);
        piece.textContent = target.textContent;
        const style = getComputedStyle(target);
        Object.assign(piece.style, { font: style.font, letterSpacing: style.letterSpacing, lineHeight: `${rect.height}px`, color: style.color });
        current.letter = target;
      }
      if (wiping) {
        dirt = add(`byte-dirt ${kind === 'photo-wipe' ? 'is-photo' : ''}`, x, y);
        dirt.style.opacity = '0';
      }
      let effect;
      if (calibrate || framing) {
        const top = Math.max(rect.top, header + 4);
        const bottom = Math.min(rect.bottom, innerHeight - 4);
        effect = add(calibrate ? 'byte-calibration' : 'byte-frame', rect.left, top + originY);
        Object.assign(effect.style, { width: `${rect.width}px`, height: `${Math.max(0, bottom - top)}px`, opacity: '0' });
        if (calibrate) effect.append(document.createElement('span'));
      }
      document.body.append(layer);
      current.disposeActor = mountActor(actor);
      if (!current.disposeActor) return false;
      if (kind === 'travel') {
        await animate(actor, [
          { opacity: 0, transform: at(workX, workY + 18, -8) },
          { opacity: 1, transform: work }
        ], 570);
        await animate(portal, [
          { opacity: 0, transform: 'scaleX(.08)' },
          { opacity: 1, transform: 'scaleX(1)' }
        ], 450);
        await animate(actor, [
          { opacity: 1, transform: work },
          { opacity: 1, transform: home, offset: .75 },
          { opacity: 0, transform: `${home} scale(.25)` }
        ], 1400);
        await animate(portal, [
          { opacity: 1, transform: 'scaleX(1)' },
          { opacity: 0, transform: 'scaleX(.08)' }
        ], 380);
        return scene === current;
      }
      const landed = straighten ? 'rotate(-24deg) translateY(4px)' : `translate(${workX - x}px, ${workY - y}px) rotate(27deg)`;
      if (piece) {
        target.classList.add('is-falling');
        await animate(piece, [{ transform: 'none' }, { transform: landed }], 740);
      }
      if (dirt) await animate(dirt, [{ opacity: 0 }, { opacity: 1 }], 550);
      await animate(portal, [{ opacity: 0, transform: 'scaleX(.08)' }, { opacity: 1, transform: 'scaleX(1)' }], 450);
      await animate(actor, [{ opacity: 0, transform: `${home} scale(.25)` }, { opacity: 1, transform: home }], 430);
      await animate(actor, [{ transform: home }, { transform: work }], 1100);
      const gesture = kind === 'rest' ? 'resting' : (kind === 'inspect' || framing) ? 'inspecting' : wiping ? 'wiping' : 'reaching';
      actor.classList.add(`is-${gesture}`);

      const textureWipe = dirt && animate(dirt, [
        { opacity: 1, clipPath: 'inset(0)' },
        { opacity: .82, clipPath: 'inset(0 24% 0 0)', offset: .38 },
        { opacity: .52, clipPath: 'inset(0 65% 0 0)', offset: .73 },
        { opacity: 0, clipPath: 'inset(0 100% 0 0)' }
      ], 2400);
      if (piece) {
        await Promise.all([
          animate(actor, [{ transform: work }, { transform: fit }], 1250),
          animate(piece, [{ transform: landed }, { transform: 'none' }], 1250)
        ]);
        target.classList.remove('is-falling');
        piece.remove();
      } else {
        const action = animate(actor, [
          { transform: work },
          { transform: at(workX - 9, workY + 5, -4), offset: .27 },
          { transform: at(workX + 8, workY - 3, 8), offset: .55 },
          { transform: at(workX - 5, workY + 1, -3), offset: .78 },
          { transform: work }
        ], 2400);
        const effects = [action];
        if (textureWipe) effects.push(textureWipe);
        if (effect) {
          effects.push(animate(effect, [
            { opacity: 0, scale: framing ? '1.09' : '1' },
            { opacity: 1, scale: '1', offset: .26 },
            { opacity: 1, scale: '1', offset: .80 },
            { opacity: 0, scale: '1' }
          ], 2400));
          if (calibrate) effects.push(animate(effect.firstElementChild, [
            { top: '0%' }, { top: '100%' }
          ], 2400));
        }
        await Promise.all(effects);
      }

      actor.classList.remove(`is-${gesture}`);
      await animate(spark, [{ opacity: 0, scale: '.25' }, { opacity: 1, scale: '1', offset: .35 }, { opacity: 0, scale: '1.4' }], 680);
      await animate(actor, [{ transform: piece ? fit : work, opacity: 1 }, { transform: home, opacity: 1, offset: .78 }, { transform: `${home} scale(.25)`, opacity: 0 }], 1180);
      await animate(portal, [{ opacity: 1, transform: 'scaleX(1)' }, { opacity: 0, transform: 'scaleX(.08)' }], 380);
      return scene === current;
    } catch (error) {
      if (scene === current && error.name !== 'AbortError') console.error(error);
      return false;
    } finally {
      if (scene === current) cancel();
    }
  }

  window.addEventListener('resize', cancel, { passive: true });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); });
  return { start, cancel, isRunning: () => Boolean(scene) };
};
