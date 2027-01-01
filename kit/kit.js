// Envia o cadastro do kit ao Brevo sem carregar o script deles (470 KB).
// Mesmo protocolo do formulário oficial: POST em action?isAjax=1, resposta em JSON.
// Usado em /kit/ e em /academy/turma/: a página de confirmação fica ao lado deste arquivo
const CONFIRME = new URL('confirme.html', document.currentScript.src);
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

// Número brasileiro com DDD vira +55…; número de outro país precisa começar com +
function normalizarCelular(texto) {
  const digitos = texto.replace(/\D/g, '');
  if (texto.trim().startsWith('+') && !digitos.startsWith('55')) {
    return /^[1-9]\d{7,14}$/.test(digitos) ? `+${digitos}` : null;
  }
  const local = digitos.replace(/^0/, '').replace(/^55(?=\d{11}$)/, '');
  return /^[1-9][1-9]9\d{8}$/.test(local) ? `+55${local}` : null;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  avisar('');

  const dados = new FormData(form);
  const celular = normalizarCelular(dados.get('CELULAR'));
  if (!celular) {
    avisar('Confira o WhatsApp: use DDD e número, como (11) 91234-5678. Fora do Brasil, comece com + e o código do país.');
    form.elements.CELULAR.focus();
    return;
  }
  dados.set('CELULAR', celular);
  // TURMA é obrigatório no formulário do Brevo: caixa desmarcada precisa ir como "nao"
  if (!dados.has('TURMA')) dados.set('TURMA', 'nao');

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
      location.assign(CONFIRME);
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
