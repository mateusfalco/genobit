// Envia o cadastro do kit ao Brevo sem carregar o script deles (470 KB).
// Mesmo protocolo do formulário oficial: POST em action?isAjax=1, resposta em JSON.
const form = document.getElementById('cadastro');
const botao = form.querySelector('button[type="submit"]');
const aviso = document.getElementById('aviso');
const rotulo = botao.textContent;

function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = !texto;
}

function liberar() {
  botao.disabled = false;
  botao.textContent = rotulo;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  avisar('');

  const dados = new FormData(form);
  if (!dados.get('cf-turnstile-response')) {
    avisar('Aguarde a verificação de segurança terminar e tente de novo.');
    return;
  }

  botao.disabled = true;
  botao.textContent = 'Enviando…';
  try {
    const resposta = await fetch(`${form.action}?isAjax=1`, {
      method: 'POST',
      body: dados,
      signal: AbortSignal.timeout(20000),
    });
    const resultado = await resposta.json();
    if (resultado.success) {
      location.assign('confirme.html');
      return;
    }
    const campos = Object.keys(resultado.errors || {});
    avisar(campos.includes('EMAIL')
      ? 'Confira o e-mail digitado e tente de novo.'
      : 'Não foi possível concluir o cadastro. Tente de novo em instantes.');
  } catch {
    avisar('Não conseguimos enviar. Confira sua conexão e tente de novo, ou escreva para academy@genobit.net.');
  }
  // Cada verificação vale para um envio só
  if (window.turnstile) window.turnstile.reset();
  liberar();
});

// Voltar pelo navegador não pode deixar o botão preso em "Enviando…"
window.addEventListener('pageshow', liberar);
