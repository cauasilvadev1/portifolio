// EDITE APENAS ESTES DADOS PARA COLOCAR SEUS LINKS REAIS.
const perfil = {
  github: "https://github.com/cauasilvadev1",
  linkedin: "https://www.linkedin.com/in/cauã-silva-734078382/",
  email: "cauavictoroliveirasilva@gmail.com"
};

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.nav-links');
menuButton.addEventListener('click', () => {
  const aberto = menu.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(aberto));
  menuButton.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
});
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  menu.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Abrir menu');
}));

function configurarLinks(seletor, url, texto) {
  document.querySelectorAll(seletor).forEach(link => {
    if (url) {
      link.href = url;
      if (!url.startsWith('mailto:')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      const small = link.querySelector('small');
      if (small) small.textContent = texto;
    } else {
      link.addEventListener('click', event => {
        event.preventDefault();
        alert('Adicione seu link no arquivo script.js para ativar este botão.');
      });
    }
  });
}
configurarLinks('[data-github]', perfil.github, perfil.github || 'Configurar perfil');
configurarLinks('[data-linkedin]', perfil.linkedin, perfil.linkedin || 'Configurar perfil');
function criarLinkGmail(assunto = '', corpo = '') {
  const parametros = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: perfil.email,
    su: assunto,
    body: corpo
  });
  return `https://mail.google.com/mail/?${parametros.toString()}`;
}

configurarLinks('[data-email]', perfil.email ? criarLinkGmail() : '', perfil.email || 'Configurar endereço');

document.getElementById('contact-form')?.addEventListener('submit', event => {
  event.preventDefault();
  if (!perfil.email) {
    alert('Configure seu endereço de e-mail no arquivo script.js para ativar o formulário.');
    return;
  }
  const nome = document.getElementById('nome').value.trim();
  const email = document.getElementById('email').value.trim();
  const mensagem = document.getElementById('mensagem').value.trim();
  const assunto = `Contato pelo portfólio - ${nome}`;
  const corpo = `Nome: ${nome}\nE-mail: ${email}\n\n${mensagem}`;
  window.open(criarLinkGmail(assunto, corpo), '_blank', 'noopener,noreferrer');
});
document.getElementById('year').textContent = new Date().getFullYear();
