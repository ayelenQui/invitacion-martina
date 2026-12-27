const giftAlias = 'martu.tarzia';
const copyControl = `
  <div class="gift-sign-alias">
    <code>${giftAlias}</code>
    <button type="button" aria-label="Copiar alias ${giftAlias}">Copiar</button>
  </div>
  <span class="gift-copy-status" role="status"></span>
`;

const gift = document.createElement('aside');
gift.className = 'gift-widget';
gift.setAttribute('aria-label', 'Regalito para Martina');
gift.innerHTML = `
  <div class="gift-cat" aria-hidden="true">
    <span class="gift-cat-sparkle">✦</span>
    <span class="gift-cat-tail"></span>
    <span class="gift-cat-body"></span>
    <span class="gift-cat-ear gift-cat-ear-left"></span>
    <span class="gift-cat-ear gift-cat-ear-right"></span>
    <span class="gift-cat-face">
      <span class="gift-cat-eyes"></span>
      <span class="gift-cat-nose"></span>
    </span>
    <span class="gift-cat-paw gift-cat-paw-left"></span>
    <span class="gift-cat-paw gift-cat-paw-right"></span>
  </div>
  <div class="gift-sign">
    <p>Si querés hacerme un regalito</p>
    ${copyControl}
  </div>
`;
document.body.append(gift);

const videoSection = document.querySelector('#recuerdos-video')?.closest('section');
if (videoSection) {
  const giftCard = document.createElement('section');
  giftCard.className = 'gift-card';
  giftCard.setAttribute('aria-labelledby', 'gift-card-title');
  giftCard.innerHTML = `
    <h3 id="gift-card-title">Si querés hacerme un regalito…</h3>
    <p>Podés enviármelo a mi alias de Mercado Pago.</p>
    ${copyControl}
    <p class="gift-card-thanks">¡Gracias por acompañarme en mis 15! <span aria-hidden="true">♡</span></p>
  `;
  videoSection.before(giftCard);
}

document.querySelectorAll('.gift-sign, .gift-card').forEach(panel => {
  const alias = panel.querySelector('code');
  const copyButton = panel.querySelector('button');
  const status = panel.querySelector('[role="status"]');
  let feedbackTimer;

  copyButton.addEventListener('click', async () => {
    clearTimeout(feedbackTimer);
    try {
      await navigator.clipboard.writeText(alias.textContent);
      copyButton.textContent = '¡Copiado!';
      status.textContent = 'Alias copiado.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(alias);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Alias seleccionado. Copialo desde el menú.';
    }

    feedbackTimer = setTimeout(() => {
      copyButton.textContent = 'Copiar';
      status.textContent = '';
    }, 2600);
  });
});
