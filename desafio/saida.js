/* ============================================================
   Aviso de saída (downsell): oferece o Desafio Barriga Firme
   (/desafio) a quem vai sair da página de vendas, ou volta do
   checkout sem comprar. Aparece no máximo uma vez por sessão.

   Quando aparece:
   - computador: o mouse sai pelo topo da janela (indo fechar a aba
     ou voltar), depois de 8 segundos na página;
   - celular: depois de 20 segundos, quem já rolou 35% da página e
     sobe rápido (gesto típico de quem vai embora);
   - quem clicou num botão de compra e voltou do checkout pelo
     "voltar" do navegador.
   ============================================================ */
(function () {
  var DESTINO = '../desafio/';
  var CHAVE_VISTO = 'downsell_visto';
  var CHAVE_CHECKOUT = 'foi_ao_checkout';

  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* sem storage: segue */ } }
  };

  var inicio = Date.now();
  var aberto = false;
  var ultimoFoco = null;

  /* Monta o aviso (fica oculto até ser chamado) */
  var wrap = document.createElement('div');
  wrap.className = 'saida';
  wrap.hidden = true;
  wrap.innerHTML =
    '<div class="saida__box" role="dialog" aria-modal="true" aria-labelledby="saida-titulo" aria-describedby="saida-texto">' +
      '<button type="button" class="saida__fechar" aria-label="Fechar">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' +
      '</button>' +
      '<p class="saida__tag">Antes de você ir</p>' +
      '<h2 class="saida__titulo" id="saida-titulo">Ainda não é hora dos 6 meses? Comece em 7 dias.</h2>' +
      '<p class="saida__texto" id="saida-texto">Com o <strong>Desafio Barriga Firme</strong>, em 7 dias você começa a tratar sua diástase e fortalecer o abdômen, para aproveitar o verão sem preocupação.</p>' +
      '<p class="saida__de">De <s>R$&nbsp;97</s> por</p>' +
      '<p class="saida__preco">R$&nbsp;67</p>' +
      '<a class="saida__cta" href="' + DESTINO + '">QUERO CONHECER O DESAFIO</a>' +
      '<button type="button" class="saida__nao">Não, obrigada</button>' +
    '</div>';
  document.body.appendChild(wrap);

  var box = wrap.querySelector('.saida__box');
  var cta = wrap.querySelector('.saida__cta');
  var focaveis = function () { return box.querySelectorAll('a[href], button'); };

  /* Leva as UTMs da página junto para o /desafio */
  var params = new URLSearchParams(location.search);
  var utm = new URLSearchParams();
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
    if (params.get(k)) utm.set(k, params.get(k));
  });
  if (utm.toString()) cta.href = DESTINO + '?' + utm.toString();

  var abrir = function (motivo) {
    if (aberto || store.get(CHAVE_VISTO)) return;
    aberto = true;
    store.set(CHAVE_VISTO, '1');
    ultimoFoco = document.activeElement;
    wrap.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { wrap.classList.add('is-open'); });
    cta.focus();
    if (typeof gtag === 'function') gtag('event', 'downsell_popup', { motivo: motivo, page: location.pathname });
    if (typeof fbq === 'function') fbq('trackCustom', 'DownsellPopup', { motivo: motivo });
  };

  var fechar = function () {
    if (!aberto) return;
    aberto = false;
    wrap.classList.remove('is-open');
    wrap.hidden = true;
    document.body.style.overflow = '';
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  };

  wrap.querySelector('.saida__fechar').addEventListener('click', fechar);
  wrap.querySelector('.saida__nao').addEventListener('click', fechar);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) fechar(); });
  document.addEventListener('keydown', function (e) {
    if (!aberto) return;
    if (e.key === 'Escape') { fechar(); return; }
    if (e.key === 'Tab') {
      var f = focaveis();
      var primeiro = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
  });

  /* Marca quem foi ao checkout, para mostrar o aviso se ela voltar */
  document.querySelectorAll('a[href*="pay.kiwify.com.br"]').forEach(function (a) {
    a.addEventListener('click', function () { store.set(CHAVE_CHECKOUT, '1'); });
  });
  var voltouDoCheckout = function () {
    if (store.get(CHAVE_CHECKOUT)) {
      store.set(CHAVE_CHECKOUT, '');
      setTimeout(function () { abrir('voltou_checkout'); }, 600);
    }
  };
  window.addEventListener('pageshow', voltouDoCheckout);

  /* Computador: mouse saindo pelo topo */
  document.addEventListener('mouseout', function (e) {
    if (e.relatedTarget || e.clientY > 0) return;
    if (Date.now() - inicio < 8000) return;
    abrir('saida_mouse');
  });

  /* Celular: subida rápida depois de já ter lido boa parte */
  var ultimoY = window.scrollY, ultimoT = Date.now(), maxLido = 0;
  window.addEventListener('scroll', function () {
    var y = window.scrollY, t = Date.now();
    var doc = document.documentElement.scrollHeight - window.innerHeight;
    if (doc > 0) maxLido = Math.max(maxLido, y / doc);
    var vel = (ultimoY - y) / Math.max(1, t - ultimoT); /* px por ms, positivo = subindo */
    if (vel > 2.2 && maxLido > 0.35 && t - inicio > 20000 && window.matchMedia('(max-width: 767px)').matches) {
      abrir('subida_rapida');
    }
    ultimoY = y; ultimoT = t;
  }, { passive: true });
})();
