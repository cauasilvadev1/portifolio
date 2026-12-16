// Articulated SVG actor. All overlays are temporary and cleaned up on interruption.
window.createRobotCleaning = function (guide, trigger) {
  let run = 0;
  let actor = null;
  let dust = null;
  let animations = [];
  const brand = document.querySelector('.site-header .brand');
  function cancel() {
    run++;
    animations.forEach(animation => animation.cancel());
    animations = [];
    actor?.remove();
    dust?.remove();
    actor = dust = null;
    guide.classList.remove('is-cleaning');
  }
  async function start(kind = 'clean', targetElement = brand) {
    cancel();
    if (!targetElement) return;
    const id = run;
    const home = trigger.getBoundingClientRect();
    const target = targetElement.getBoundingClientRect();
    if (target.bottom < 0 || target.top >= innerHeight) return;
    const width = 116, height = 142;
    const homeVisible = home.bottom > 0 && home.top < innerHeight;
    const startX = homeVisible ? home.left + home.width / 2 - width / 2 : innerWidth - width - 20;
    const startY = homeVisible ? home.top + home.height / 2 - height / 2 : innerHeight - height - 15;
    const endX = Math.max(8, Math.min(innerWidth - width - 8, target.left + target.width / 2 - width * .55));
    const endY = Math.max(8, Math.min(innerHeight - height - 8, kind === 'clean' ? target.bottom - 42 : target.top + 20));
    actor = document.createElement('button');
    actor.type = 'button';
    actor.className = 'robot-cleaner';
    actor.dataset.scene = kind;
    actor.setAttribute('aria-label', 'Interromper a limpeza e conversar com o robô');
    actor.style.left = `${startX}px`;
    actor.style.top = `${startY}px`;
    actor.innerHTML = `<svg viewBox="0 0 180 220" aria-hidden="true">
      <defs><linearGradient id="clean-shell" x2="1" y2="1"><stop stop-color="#4a80a8"/><stop offset=".48" stop-color="#214d70"/><stop offset="1" stop-color="#0b2138"/></linearGradient><linearGradient id="clean-cloth" x2="1" y2="1"><stop stop-color="#b3eeff"/><stop offset="1" stop-color="#3d9cc8"/></linearGradient></defs>
      <ellipse class="clean-shadow" cx="90" cy="208" rx="38" ry="5" fill="#168bff" opacity=".12"/>
      <g class="clean-legs" fill="#16354e" stroke="#6695b7"><rect x="62" y="182" width="22" height="14" rx="7"/><rect x="98" y="182" width="22" height="14" rx="7"/></g>
      <g class="clean-torso"><rect x="58" y="143" width="66" height="43" rx="15" fill="url(#clean-shell)" stroke="#6b99bd"/><rect x="76" y="132" width="27" height="16" rx="6" fill="#527fa2"/><g class="clean-front"><text x="91" y="171" text-anchor="middle" fill="#7ccaff" font-size="17" font-family="monospace">&lt;/&gt;</text></g><g class="clean-back"><path d="M76 157h31m-31 7h31m-31 7h31" stroke="#0a2035" stroke-width="3" stroke-linecap="round"/><circle cx="114" cy="177" r="2" fill="#79cfff"/></g></g>
      <g class="clean-left-arm"><path d="M59 153Q39 158 41 179" fill="none" stroke="#4f83aa" stroke-width="12" stroke-linecap="round"/><ellipse cx="42" cy="182" rx="9" ry="8" fill="#95bed8"/></g>
      <g class="clean-head"><path d="M90 35V22" stroke="#669fc5" stroke-width="3"/><circle cx="90" cy="17" r="5" fill="#89ddff"/><rect x="28" y="37" width="124" height="96" rx="29" fill="url(#clean-shell)" stroke="#77a7cb" stroke-width="1.5"/>
      <g class="clean-front"><rect x="41" y="54" width="98" height="49" rx="16" fill="#051624"/><g fill="#91e3ff"><rect x="62" y="68" width="12" height="21" rx="6"/><rect x="105" y="68" width="12" height="21" rx="6"/></g><path d="M81 116q9 8 18 0" fill="none" stroke="#8dd6f5" stroke-width="2" stroke-linecap="round"/></g>
      <g class="clean-back"><path d="M90 43v82" stroke="#426c8b"/><rect x="48" y="65" width="80" height="46" rx="14" fill="#193a54" stroke="#497794"/><path d="M66 79h45m-45 9h45m-45 9h45" stroke="#0c2236" stroke-width="4" stroke-linecap="round"/><circle cx="139" cy="86" r="9" fill="#5989aa"/><path d="M147 71v27" stroke="#82d5f4" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="52" r="2" fill="#759bb6"/><circle cx="140" cy="118" r="2" fill="#759bb6"/></g></g>
      <g class="clean-working-arm"><path d="M122 153Q153 132 143 98" fill="none" stroke="#47799e" stroke-width="12" stroke-linecap="round"/><circle cx="146" cy="127" r="7" fill="#719fbf"/><g class="clean-rag"><path d="M124 69l39-6 7 41-18-4-25 9z" fill="url(#clean-cloth)" stroke="#c1efff"/><path d="M133 72l5 28m12-31 5 27" stroke="#4c9ebf" stroke-width="1.5" opacity=".7"/><ellipse cx="144" cy="103" rx="9" ry="6" fill="#9ac9e1"/></g></g>
    </svg>`;
    actor.addEventListener('click', () => { cancel(); trigger.click(); });
    dust = document.createElement('div');
    dust.className = 'robot-logo-dust';
    dust.setAttribute('aria-hidden', 'true');
    Object.assign(dust.style, { left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px`, height: `${target.height}px` });
    dust.innerHTML = '<span class="clean-grime"></span><span class="clean-motes">· ˙ ·</span><span class="clean-glint">✦</span>';
    document.body.append(dust, actor);
    guide.classList.add('is-cleaning');
    const current = actor, particles = dust;
    async function animate(element, frames, duration, options = {}) {
      if (id !== run) throw new Error('cancelled');
      const animation = element.animate(frames, { duration, fill: 'forwards', easing: 'ease-in-out', ...options });
      animations.push(animation);
      await animation.finished;
      if (id !== run) throw new Error('cancelled');
    }
    try {
      if (kind !== 'clean') {
        particles.style.opacity = '0';
        if (kind === 'rest') {
          current.classList.add('is-resting');
          await animate(current, [{ transform: 'translateY(0)' }, { transform: 'translateY(12px)', offset: .2 }, { transform: 'translateY(12px)', offset: .8 }, { transform: 'translateY(0)' }], 5000);
        } else {
          await animate(current, [{ opacity: .3, transform: 'translate(0,0)' }, { opacity: 1, transform: `translate(${endX - startX}px,${endY - startY}px)` }], 1500);
          current.style.left = `${endX}px`; current.style.top = `${endY}px`;
          animations.forEach(a => { if (a.effect?.target === current) a.cancel(); });
          current.classList.add('is-working');
          current.classList.toggle('is-facing-back', kind !== 'inspect');
          const prop = current.querySelector('.clean-rag');
          if (kind === 'inspect') {
            prop.innerHTML = '<circle cx="142" cy="82" r="21" fill="#61ccff22" stroke="#b0deef" stroke-width="6"/><circle cx="142" cy="82" r="14" fill="none" stroke="#5caad0"/><path d="M129 99l-13 20" stroke="#759ab7" stroke-width="9" stroke-linecap="round"/><path d="M134 69q6-5 12-2" fill="none" stroke="#d8f8ff" stroke-width="3" stroke-linecap="round"/>';
            current.classList.add('is-inspecting');
            await animate(current, [{ transform: 'translateX(0)' }, { transform: 'translateX(-16px) rotate(-5deg)', offset: .35 }, { transform: 'translateX(12px) rotate(4deg)', offset: .75 }, { transform: 'translateX(0)' }], 4000);
          } else {
            prop.innerHTML = '<path d="M142 65a13 13 0 0 0-13 19l-17 25a5 5 0 0 0 8 6l18-26a13 13 0 0 0 16-18l-9 12-8-5z" fill="#b4cfe0" stroke="#628bad" stroke-width="2"/>';
            current.classList.add('is-tightening');
            const indicator = document.createElement('span');
            indicator.className = 'robot-fix-indicator';
            indicator.textContent = '✧';
            particles.replaceChildren(indicator);
            particles.style.opacity = '1';
            await animate(indicator, [{ opacity: .2, transform: 'rotate(-12deg)' }, { opacity: .6, transform: 'rotate(12deg)', offset: .6 }, { opacity: 1, transform: 'rotate(0deg)' }], 3500);
            await animate(indicator, [{ opacity: 1 }, { opacity: 0 }], 700);
          }
          current.classList.remove('is-facing-back', 'is-working', 'is-inspecting', 'is-tightening');
          await animate(current.querySelector('.clean-head'), [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg)', offset: .5 }, { transform: 'rotate(0)' }], 600);
        }
        await animate(current, [{ opacity: 1 }, { opacity: 0 }], 500);
        return;
      }
      await animate(current, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(0deg)' }], 700);
      const dx = endX - startX, dy = endY - startY;
      await animate(current, [
        { transform: 'translate(0,0) rotate(0deg)' },
        { transform: `translate(${dx * .4}px,${dy * .65}px) rotate(-12deg)`, offset: .5 },
        { transform: `translate(${dx}px,${dy}px) rotate(0deg)` }
      ], 1900);
      current.style.left = `${endX}px`; current.style.top = `${endY}px`;
      animations.forEach(a => { if (a.effect?.target === current) a.cancel(); });
      current.classList.add('is-facing-back');
      await animate(current.querySelector('.clean-head'), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.7)' }, { transform: 'scaleX(1)' }], 550);
      current.classList.add('is-wiping');
      // Raise the cloth to the real logo, not just next to the robot.
      const contactY = target.top + target.height * .55;
      const contactX = target.left + target.width * .65;
      current.style.setProperty('--wipe-x', `${(contactX - endX) / (width / 180) - 144}px`);
      current.style.setProperty('--wipe-y', `${(contactY - endY) / (height / 220) - 85}px`);
      const handX = (contactX - endX) / (width / 180);
      const handY = (contactY - endY) / (height / 220) + 18;
      current.querySelector('.clean-working-arm > path').setAttribute('d', `M122 153 Q166 85 ${handX} ${handY}`);
      current.querySelector('.clean-working-arm > circle').setAttribute('cy', '85');
      await Promise.all([
        animate(particles.querySelector('.clean-grime'), [{ opacity: .6, clipPath: 'inset(0 0 0 0)' }, { opacity: .35, clipPath: 'inset(0 30% 0 0)', offset: .4 }, { opacity: 0, clipPath: 'inset(0 100% 0 0)' }], 3600),
        animate(particles.querySelector('.clean-motes'), [{ opacity: 0, transform: 'translate(0,0)' }, { opacity: .6, offset: .3 }, { opacity: 0, transform: 'translate(-20px,25px)' }], 3600)
      ]);
      current.classList.remove('is-wiping');
      current.querySelector('.clean-working-arm > path').setAttribute('d', 'M122 153Q153 132 143 98');
      current.querySelector('.clean-working-arm > circle').setAttribute('cy', '127');
      await animate(current, [{ transform: 'translateY(0)' }, { transform: 'translateY(12px) rotate(-6deg)' }], 550);
      await animate(particles.querySelector('.clean-glint'), [{ opacity: 0, transform: 'scale(.2) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(35deg)', offset: .4 }, { opacity: 0, transform: 'scale(.3) rotate(80deg)' }], 800);
      current.classList.remove('is-facing-back');
      const destination = trigger.getBoundingClientRect();
      if (destination.bottom <= 0 || destination.top >= innerHeight) {
        await animate(current, [{ opacity: 1, transform: 'translateY(12px)' }, { opacity: 0, transform: 'translateY(25px) scale(.9)' }], 600);
      } else {
        await animate(current, [{ transform: 'translateY(12px)' }, { transform: `translate(${destination.left + destination.width / 2 - width / 2 - endX}px,${destination.top + destination.height / 2 - height / 2 - endY}px)` }], 1900);
      }
    } catch (error) {
      if (id === run && error.name !== 'AbortError') console.warn('Cena de limpeza interrompida.', error);
    } finally { if (id === run) cancel(); }
  }
  window.addEventListener('resize', cancel, { passive: true });
  return { start, cancel, isRunning: () => actor !== null };
};
