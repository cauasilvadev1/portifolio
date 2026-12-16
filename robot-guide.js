// Guia local: navegação com respostas prontas, sem serviços externos.
(() => {
  const hero = document.getElementById('inicio');
  const slot = hero.querySelector('.hero-art');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [
    ['inicio', 'Eu te mostro o portfólio do Cauã em cinco passos. Vamos conhecer o que ele está construindo?'],
    ['sobre', 'A experiência do Cauã com rotinas administrativas despertou o interesse dele por automação. Hoje ele estuda ADS e Full Stack.'],
    ['habilidades', 'Ele usa HTML e CSS e está aprendendo JavaScript. Este passeio é um exemplo de interação na página.'],
    ['projetos', 'A Nexora está em desenvolvimento. Você pode conhecer o processo e ver o código das telas de Login e Cadastro.'],
    ['contato', 'Quer conversar com o Cauã? O formulário abre o Gmail para você revisar a mensagem antes de enviar.']
  ];
  let returnFocus = null;
  let touring = false;
  let step = 0;
  let open = false;
  let idleVisible = false;
  let keyboardNearby = false;
  let idleTimer = 0;
  let nextSceneAt = Date.now() + 12000;
  let sceneGeneration = 0;
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('caua-guide-dismissed') === '1'; } catch {}

  const guide = document.createElement('aside');
  guide.className = 'robot-guide';
  guide.setAttribute('aria-label', 'Guia do portfólio');
  guide.innerHTML = `
    <div class="robot-bubble" id="robot-bubble">
      <span class="robot-step">SEU GUIA POR AQUI</span>
      <p class="robot-speech" aria-live="polite" aria-atomic="true"></p>
      <div class="robot-actions">
        <button type="button" class="robot-back">Voltar</button>
        <button type="button" class="robot-next">Bora! →</button>
        <button type="button" class="robot-minimize">Minimizar</button>
        <button type="button" class="robot-dismiss">Vou explorar</button>
      </div>
    </div>
    <button type="button" class="robot-trigger" aria-label="Conversar com o robô guia" aria-controls="robot-bubble" aria-expanded="true">
      <span class="robot-character" aria-hidden="true"><span class="robot-antenna"></span><span class="robot-head"><span class="robot-face"><span></span><span></span></span><span class="robot-smile"></span></span><span class="robot-body">&lt;/&gt;</span><span class="robot-hand"><span class="robot-tool">🔧</span></span><span class="robot-repair-plate">CS.dev<span class="robot-screw">+</span></span><span class="robot-sparks">✦</span></span>
    </button>
    <div class="robot-invitation"><p>Quer conhecer meu trabalho? Eu te guio.</p><button type="button" class="robot-start-tour">Fazer um tour rápido →</button></div>`;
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
  const cleaning = window.createRobotCleaning(guide, trigger);
  const sceneOrder = window.createSceneRotation(['clean', 'inspect', 'repair', 'rest']);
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
    return {
      clean: visible(brand) ? brand : null,
      inspect: card || (idleVisible ? slot : null),
      repair: card || (idleVisible ? slot : null),
      rest: idleVisible ? trigger : null
    };
  }

  function stopRepair() {
    clearTimeout(idleTimer);
    sceneGeneration++;
    if (cleaning.isRunning()) nextSceneAt = Date.now() + cooldown();
    cleaning.cancel();
    guide.classList.remove('is-repairing');
  }
  function scheduleRepair() {
    clearTimeout(idleTimer);
    if (cleaning.isRunning() || open || touring || keyboardNearby || document.hidden || reducedMotion.matches) return;
    idleTimer = setTimeout(async () => {
      if (document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) {
        idleTimer = setTimeout(scheduleRepair, 10000);
        return;
      }
      const targets = sceneTargets();
      const kind = sceneOrder.take(Object.keys(targets).filter(name => targets[name]));
      if (!kind) { idleTimer = setTimeout(scheduleRepair, 10000); return; }
      const generation = ++sceneGeneration;
      try { await cleaning.start(kind, targets[kind]); }
      finally {
        if (generation === sceneGeneration) {
          nextSceneAt = Date.now() + cooldown();
          scheduleRepair();
        }
      }
    }, Math.max(0, nextSceneAt - Date.now()));
  }

  function position() {
    const target = touring && step > 0
      ? document.getElementById(steps[step][0]).querySelector('.container')
      : slot;
    guide.classList.toggle('is-section-guide', touring && step > 0);
    if (guide.parentElement !== target) target.prepend(guide);
  }
  function render() {
    stopRepair();
    guide.classList.toggle('is-touring', touring);
    guide.classList.toggle('is-collapsed', !open);
    bubble.hidden = !open;
    invitation.hidden = open;
    start.textContent = touring ? `Continuar passeio · ${step + 1} de ${steps.length}` : 'Fazer um tour rápido →';
    back.hidden = !touring || step === 0;
    trigger.setAttribute('aria-expanded', String(open));
    trigger.setAttribute('aria-label', open ? 'Minimizar guia' : 'Abrir guia do portfólio');
    progress.textContent = touring ? `PASSEIO · ${step + 1} DE ${steps.length}` : 'SEU GUIA POR AQUI';
    speech.textContent = touring ? steps[step][1] : 'Oi! Posso te mostrar o portfólio do Cauã?';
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
    document.getElementById(steps[step][0]).scrollIntoView({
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
  render();

  // Translate the eyes separately from their blink transform.
  let lookFrame = 0;
  let pointerPosition = null;
  function resetLook() {
    cancelAnimationFrame(lookFrame);
    lookFrame = 0;
    pointerPosition = null;
    ['--robot-eye-x', '--robot-eye-y', '--robot-head-turn'].forEach(name => guide.style.removeProperty(name));
  }
  function updateLook() {
    lookFrame = 0;
    if (!pointerPosition || reducedMotion.matches || document.hidden) return;
    const rect = trigger.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) { resetLook(); return; }
    const clamp = value => Math.max(-1, Math.min(1, value));
    const x = clamp((pointerPosition.x - rect.left - rect.width / 2) / 250);
    const y = clamp((pointerPosition.y - rect.top - rect.height * 0.4) / 200);
    guide.style.setProperty('--robot-eye-x', `${x * 7}px`);
    guide.style.setProperty('--robot-eye-y', `${y * 5}px`);
    guide.style.setProperty('--robot-head-turn', `${x * 5}deg`);
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) { resetLook(); return; }
    pointerPosition = { x: event.clientX, y: event.clientY };
    if (!lookFrame) lookFrame = requestAnimationFrame(updateLook);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetLook);
  window.addEventListener('blur', resetLook);
  window.addEventListener('scroll', resetLook, { passive: true });
  reducedMotion.addEventListener('change', resetLook);
  reducedMotion.addEventListener('change', () => { stopRepair(); scheduleRepair(); });
  guide.addEventListener('focusin', () => { keyboardNearby = true; stopRepair(); });
  guide.addEventListener('focusout', event => {
    if (!guide.contains(event.relatedTarget)) { keyboardNearby = false; scheduleRepair(); }
  });
  new IntersectionObserver(([entry]) => {
    idleVisible = entry.isIntersecting;
    // The cleaner stays by the sticky logo even when its home leaves the viewport.
    if (cleaning.isRunning()) return;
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
    if (document.hidden) resetLook();
    document.documentElement.classList.toggle('guide-motion-paused', document.hidden);
    if (document.hidden || reducedMotion.matches) stopRepair();
    else nextSceneAt = Math.max(nextSceneAt, Date.now() + 10000);
    scheduleRepair();
  }
  document.addEventListener('visibilitychange', pauseMotion);
})();
