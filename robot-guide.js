// Guia local: navegação com respostas prontas, sem serviços externos.
(() => {
  const hero = document.getElementById('inicio');
  const slot = hero.querySelector('.hero-art');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [
    ['inicio', 'Oi, eu sou o Byte! Vou te mostrar em cinco passos quem é o Cauã e o que ele está construindo.'],
    ['sobre', 'A experiência do Cauã com rotinas administrativas despertou o interesse dele por automação. Hoje ele estuda ADS e Full Stack.'],
    ['habilidades', 'Ele usa HTML e CSS e está aprendendo JavaScript. Este passeio é um exemplo de interação na página.'],
    ['projetos', 'Aqui você pode ver o projeto de Login e Cadastro, que o Cauã criou para praticar formulários. O código está no GitHub.'],
    ['contato', 'Quer conversar com o Cauã? O formulário abre o Gmail para você revisar a mensagem antes de enviar.']
  ];
  let returnFocus = null;
  let touring = false;
  let step = 0;
  let open = false;
  let idleVisible = false;
  let keyboardNearby = false;
  let idleTimer = 0;
  let nextSceneAt = Date.now() + 9000 + Math.random() * 7000;
  let sceneGeneration = 0;
  let destination = null;
  let destinationExpiresAt = 0;
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('caua-guide-dismissed') === '1'; } catch {}

  const guide = document.createElement('aside');
  guide.className = 'robot-guide';
  guide.setAttribute('aria-label', 'Byte, guia do portfólio');
  guide.innerHTML = `
    <div class="robot-bubble" id="robot-bubble">
      <span class="robot-step">BYTE, SEU GUIA</span>
      <p class="robot-speech" aria-live="polite" aria-atomic="true"></p>
      <div class="robot-actions">
        <button type="button" class="robot-back">Voltar</button>
        <button type="button" class="robot-next">Bora! →</button>
        <button type="button" class="robot-minimize">Minimizar</button>
        <button type="button" class="robot-dismiss">Vou explorar</button>
      </div>
    </div>
    <button type="button" class="robot-trigger" aria-label="Conversar com o Byte" aria-controls="robot-bubble" aria-expanded="true">
    </button>
    <div class="robot-invitation"><p>Oi, eu sou o Byte! Quer conhecer os projetos do Cauã? Vem comigo.</p><button type="button" class="robot-start-tour">Fazer um tour rápido →</button></div>`;
  slot.replaceChildren();
  slot.classList.add('robot-home');
  slot.removeAttribute('aria-hidden');
  slot.append(guide);
  const bubble = guide.querySelector('.robot-bubble');
  const speech = guide.querySelector('.robot-speech');
  const progress = guide.querySelector('.robot-step');
  const next = guide.querySelector('.robot-next');
  const back = guide.querySelector('.robot-back');
  const minimize = guide.querySelector('.robot-minimize');
  const start = guide.querySelector('.robot-start-tour');
  const dismiss = guide.querySelector('.robot-dismiss');
  const trigger = guide.querySelector('.robot-trigger');
  const invitation = guide.querySelector('.robot-invitation');
  let mountModel;
  import('./robot-3d.js').then(({ mountRobot }) => {
    mountRobot(trigger, reducedMotion);
    mountModel = mountRobot;
    scheduleRepair();
  }).catch(() => { trigger.hidden = true; });
  const scenes = window.createByteScenes(
    actor => mountModel?.(actor, reducedMotion, { actor: true })
  );
  const sceneOrder = window.createSceneRotation(['clean', 'inspect', 'repair', 'rest', 'letter', 'letter-wipe', 'photo-wipe', 'travel', 'straighten', 'calibrate', 'frame']);
  const cooldown = () => 45000 + Math.floor(Math.random() * 45000);
  function visible(element) {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.top >= 0 && rect.top < window.innerHeight - 100 && rect.bottom > 80;
  }
  function sceneTargets() {
    const cards = [...document.querySelectorAll('.project-card, .skill, .info-card')];
    const card = cards.find(visible);
    const brand = document.querySelector('.site-header .brand');
    const letter = document.querySelector('.byte-target');
    const letterRect = letter.getBoundingClientRect();
    const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
    const visibleLetter = letterRect.top > headerBottom + 30 && letterRect.bottom < innerHeight - 65 ? letter : null;
    const photo = [...document.querySelectorAll('.project-preview')].find(image => {
      const rect = image.getBoundingClientRect();
      return image.complete && image.naturalWidth &&
        Math.min(rect.bottom, innerHeight) - Math.max(rect.top, headerBottom) > 100;
    });
    const fromProjects = visibleLetter || photo;
    const origin = fromProjects ? (visibleLetter || photo) : [...document.querySelectorAll('#inicio h1, #sobre h2, #habilidades h2')].find(visible);
    const arrival = destination === 'projects'
      ? (visibleLetter ? ['letter-wipe', visibleLetter] : photo ? ['photo-wipe', photo] : null)
      : destination === 'skills' && visible(document.querySelector('#habilidades .skill'))
        ? ['inspect', document.querySelector('#habilidades .skill')]
        : null;
    return {
      arrival,
      travel: !destination && origin ? [origin, fromProjects ? 'skills' : 'projects'] : null,
      straighten: visibleLetter,
      calibrate: [...document.querySelectorAll('.skill')].find(visible),
      frame: photo,
      letter: visibleLetter,
      'letter-wipe': visibleLetter,
      'photo-wipe': photo,
      clean: visible(brand) ? brand : null,
      inspect: card || (idleVisible ? slot : null),
      repair: card || (idleVisible ? slot : null),
      rest: idleVisible ? trigger : null
    };
  }

  function stopRepair() {
    clearTimeout(idleTimer);
    sceneGeneration++;
    destination = null;
    if (scenes.isRunning()) nextSceneAt = Date.now() + cooldown();
    scenes.cancel();
    guide.classList.remove('is-byte-away');
  }
  function scheduleRepair() {
    clearTimeout(idleTimer);
    if (!mountModel || reaction || scenes.isRunning() || open || touring || keyboardNearby || document.hidden || reducedMotion.matches) return;
    idleTimer = setTimeout(async () => {
      if (document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) {
        idleTimer = setTimeout(scheduleRepair, 10000);
        return;
      }
      if (destination && Date.now() >= destinationExpiresAt) destination = null;
      const targets = sceneTargets();
      if (destination && !targets.arrival) {
        idleTimer = setTimeout(scheduleRepair, Math.max(0, destinationExpiresAt - Date.now()));
        return;
      }
      const arrival = targets.arrival;
      const kind = arrival?.[0] || sceneOrder.take(Object.keys(targets).filter(name => name !== 'arrival' && targets[name]));
      const target = arrival?.[1] || (kind === 'travel' ? targets.travel[0] : targets[kind]);
      if (!kind) { idleTimer = setTimeout(scheduleRepair, 10000); return; }
      const generation = ++sceneGeneration;
      guide.classList.add('is-byte-away');
      try {
        if (arrival) destination = null;
        const completed = await scenes.start(kind, target);
        if (completed && kind === 'travel') {
          destination = targets.travel[1];
          destinationExpiresAt = Date.now() + 90000;
        }
      }
      finally {
        if (generation === sceneGeneration) {
          guide.classList.remove('is-byte-away');
          nextSceneAt = Date.now() + (kind === 'travel' && destination ? 2000 : cooldown());
          scheduleRepair();
        }
      }
    }, sceneTargets().arrival ? 1200 : Math.max(0, nextSceneAt - Date.now()));
  }

  let reaction = null;
  function clearReaction() {
    if (!reaction) return;
    clearTimeout(reaction.timer);
    reaction.dispose();
    reaction.host.remove();
    reaction = null;
    guide.classList.remove('is-byte-away');
  }
  function gesture(host, kind, target) {
    host.dispatchEvent(new CustomEvent('byte:gesture', { detail: { kind, target } }));
  }
  function reactToAction(kind, target) {
    if (!mountModel || scenes.isRunning() || open || touring || reducedMotion.matches || document.hidden) return;
    clearReaction();
    const host = document.createElement('div');
    host.className = 'byte-reaction';
    host.dataset.reaction = kind;
    host.setAttribute('aria-hidden', 'true');
    document.body.append(host);
    try {
      const dispose = mountModel(host, reducedMotion, { actor: true });
      guide.classList.add('is-byte-away');
      reaction = { host, dispose, timer: setTimeout(() => { clearReaction(); scheduleRepair(); }, 1900) };
      clearTimeout(idleTimer);
      gesture(host, kind, target);
    } catch {
      host.remove();
    }
  }

  function position() {
    const target = touring && step > 0
      ? document.getElementById(steps[step][0]).querySelector('.container')
      : slot;
    guide.classList.toggle('is-section-guide', touring && step > 0);
    if (guide.parentElement !== target) target.prepend(guide);
  }
  function render() {
    clearReaction();
    stopRepair();
    guide.classList.toggle('is-touring', touring);
    guide.classList.toggle('is-collapsed', !open);
    bubble.hidden = !open;
    invitation.hidden = open;
    start.textContent = touring ? `Continuar passeio · ${step + 1} de ${steps.length}` : 'Fazer um tour rápido →';
    back.hidden = !touring || step === 0;
    trigger.setAttribute('aria-expanded', String(open));
    trigger.setAttribute('aria-label', open ? 'Minimizar guia' : 'Conversar com o Byte');
    progress.textContent = touring ? `PASSEIO · ${step + 1} DE ${steps.length}` : 'BYTE, SEU GUIA';
    speech.textContent = touring ? steps[step][1] : 'Eu sou o Byte. Cuido dos detalhes por aqui e posso te mostrar o portfólio do Cauã. Bora?';
    next.textContent = touring ? (step === steps.length - 1 ? 'Concluir ✓' : 'Próximo →') : 'Bora! →';
    dismiss.textContent = 'Dispensar guia';
    position();
    scheduleRepair();
  }
  function close() {
    const scrollPosition = window.scrollY;
    touring = false;
    open = false;
    dismissed = true;
    try { sessionStorage.setItem('caua-guide-dismissed', '1'); } catch {}
    render();
    (returnFocus?.isConnected ? returnFocus : trigger).focus({ preventScroll: true });
    window.scrollTo({ top: scrollPosition, behavior: 'instant' });
  }
  function visit() {
    render();
    next.focus({ preventScroll: true });
    const section = document.getElementById(steps[step][0]);
    gesture(trigger, 'point', section.querySelector('h1, h2'));
    section.scrollIntoView({
      behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start'
    });
  }
  next.addEventListener('click', () => {
    if (!touring) { touring = true; step = 0; visit(); }
    else if (step < steps.length - 1) { step++; visit(); }
    else close();
  });
  back.addEventListener('click', () => { if (step > 0) { step--; visit(); } });
  function minimizeGuide() {
    open = false;
    render();
    start.focus({ preventScroll: true });
  }
  minimize.addEventListener('click', minimizeGuide);
  dismiss.addEventListener('click', close);
  guide.querySelector('.robot-start-tour').addEventListener('click', () => {
    if (!touring) { returnFocus = start; step = 0; }
    open = true; touring = true; visit();
  });
  trigger.addEventListener('click', () => {
    if (open) minimizeGuide();
    else { returnFocus = trigger; open = true; render(); next.focus({ preventScroll: true }); }
  });
  guide.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) { event.preventDefault(); close(); }
  });
  // Manual navigation ends the tour; the visitor stays in control.
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
    if (open || touring) { touring = false; open = false; dismissed = true; render(); }
  }));
  const projectsHeading = document.querySelector('#projetos h2');
  document.querySelectorAll('a[href="#projetos"], a[download]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.hasAttribute('download')) reactToAction('download');
      else reactToAction('point', projectsHeading);
    });
  });
  render();

  reducedMotion.addEventListener('change', () => { clearReaction(); stopRepair(); scheduleRepair(); });
  guide.addEventListener('focusin', () => { keyboardNearby = true; clearTimeout(idleTimer); });
  guide.addEventListener('focusout', event => {
    if (!guide.contains(event.relatedTarget)) { keyboardNearby = false; scheduleRepair(); }
  });
  new IntersectionObserver(([entry]) => {
    idleVisible = entry.isIntersecting;
    scheduleRepair();
  }, { threshold: 0.5 }).observe(trigger);

  const rain = document.createElement('div');
  rain.className = 'code-rain';
  rain.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 28; i++) {
    const column = document.createElement('span');
    column.textContent = Array.from({ length: 20 }, (_, j) => '01<>{}/;'[(i * 3 + j * 5) % 8]).join('\n');
    column.style.left = `${i * 3.7}%`;
    column.style.animationDelay = `${-i * 2.6}s`;
    column.style.animationDuration = `${18 + i % 5 * 2}s`;
    rain.append(column);
  }
  hero.prepend(rain);
  function pauseMotion() {
    document.documentElement.classList.toggle('guide-motion-paused', document.hidden);
    if (document.hidden || reducedMotion.matches) { clearReaction(); stopRepair(); }
    else nextSceneAt = Math.max(nextSceneAt, Date.now() + 10000);
    scheduleRepair();
  }
  document.addEventListener('visibilitychange', pauseMotion);
  window.addEventListener('scroll', () => {
    if (destination && sceneTargets().arrival) scheduleRepair();
  }, { passive: true });
})();
