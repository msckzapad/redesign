(() => {
  'use strict';

  document.querySelectorAll('[data-fsp-switch]').forEach((photo) => {
    const controls = photo.querySelector('.fsp-mode__switch');
    const choices = [...controls.querySelectorAll('[data-fsp-view]')];
    const primary = photo.querySelector('.fsp-mode__layer');
    const alternate = photo.querySelector('.fsp-mode__alternate');
    const template = photo.querySelector('[data-fsp-alternate]');
    const status = photo.querySelector('[data-fsp-mode-status]');
    const variantSwitch = photo.dataset.fspSwitch === 'variants';
    const group = photo.closest('.fsp-card, .fsp-project-hero');
    const cardLink = group.querySelector('.fsp-card__link');
    let activeChoice = choices[0];
    let alternateReady;

    function loadAlternate() {
      if (!alternateReady) {
        const image = template.content.firstElementChild.cloneNode(true);
        image.loading = 'eager';
        alternateReady = new Promise((resolve) => {
          image.addEventListener('load', () => resolve(true), { once: true });
          image.addEventListener('error', () => {
            image.remove();
            alternateReady = undefined;
            resolve(false);
          }, { once: true });
          alternate.append(image);
        });
      }
      return alternateReady;
    }

    function updateVariant(choice) {
      const { fspView, fspVariantPrice, fspVariantNote } = choice.dataset;
      const price = group.querySelector('[data-fsp-current-price]');
      const label = choice.getAttribute('aria-label');
      price.textContent = 'от ' + fspVariantPrice;
      status.textContent = label + ', ' + price.textContent;
      const destination = new URL(cardLink ? cardLink.href : location.href);
      if (fspView === 'lounge') destination.searchParams.set('variant', 'lounge');
      else destination.searchParams.delete('variant');
      if (cardLink) {
        cardLink.href = destination.href;
      } else {
        group.querySelector('[data-fsp-current-note]').textContent = fspVariantNote;
        const variantInput = document.querySelector('[data-fsp-enquiry] [name="variant"]');
        variantInput.value = label;
        document.querySelector('[data-fsp-enquiry-selection]').textContent = ' · ' + label;
        if (destination.href !== location.href) history.replaceState(history.state, '', destination);
      }
    }

    async function select(choice) {
      const mode = choice.dataset.fspView;
      const isAlternate = choice === choices[1];
      activeChoice = choice;
      status.textContent = '';
      if (isAlternate) {
        controls.dataset.loading = '';
        const loaded = await loadAlternate();
        delete controls.dataset.loading;
        if (activeChoice !== choice) return;
        if (!loaded) {
          status.textContent = 'Фото не загрузилось. Повторите попытку.';
          return;
        }
      }
      photo.dataset.fspMode = mode;
      primary.setAttribute('aria-hidden', String(isAlternate));
      alternate.setAttribute('aria-hidden', String(!isAlternate));
      choices.forEach((button) => {
        button.setAttribute('aria-pressed', String(button === choice));
      });
      if (variantSwitch) updateVariant(choice);
    }

    controls.hidden = false;
    choices[1].addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') loadAlternate();
    });
    choices.forEach((choice) => choice.addEventListener('click', () => select(choice)));
    controls.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const target = choices[event.key === 'ArrowLeft' || event.key === 'Home' ? 0 : 1];
      select(target);
      target.focus();
      event.preventDefault();
    });
    if (variantSwitch && !cardLink && new URLSearchParams(location.search).get('variant') === 'lounge') {
      select(choices[1]);
    }
  });

  if ('IntersectionObserver' in window && Element.prototype.animate &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const arrival = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        arrival.unobserve(target);
        target.animate(
          [{ opacity: .8, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 390, easing: 'cubic-bezier(.22,.75,.22,1)' }
        );
      });
    }, { threshold: .12 });
    document.querySelectorAll('.fsp-section-head, .fsp-project-section, .fsp-enquiry').forEach((section) => arrival.observe(section));
  }

  if (typeof HTMLDialogElement !== 'undefined') {
    let lightbox;
    let slide;
    let caption;
    let controls;
    let openFrom;
    let gallery = [];
    let index = 0;
    let swipeStart;

    function show(indexToShow) {
      index = (indexToShow + gallery.length) % gallery.length;
      const entry = gallery[index];
      const thumb = entry.querySelector('img');
      slide.src = entry.href;
      slide.alt = thumb.alt;
      caption.textContent = gallery.length > 1 ? `${thumb.alt} · ${index + 1} из ${gallery.length}` : thumb.alt;
      lightbox.classList.remove('is-zoomed');
      const zoom = lightbox.querySelector('[data-fsp-zoom]');
      zoom.setAttribute('aria-pressed', 'false');
      zoom.setAttribute('aria-label', 'Увеличить изображение');
      lightbox.querySelector('.fsp-lightbox__canvas').scrollTo(0, 0);
    }

    function buildLightbox() {
      const dialog = document.createElement('dialog');
      dialog.className = 'fsp-lightbox';
      dialog.setAttribute('aria-label', 'Галерея проекта');
      dialog.innerHTML = `
        <div class="fsp-lightbox__bar">
          <p aria-live="polite"></p>
          <button type="button" aria-pressed="false" aria-label="Увеличить изображение" title="Увеличить" data-fsp-zoom>＋</button>
          <button type="button" aria-label="Закрыть галерею" title="Закрыть" data-fsp-close autofocus>×</button>
        </div>
        <div class="fsp-lightbox__canvas"><img alt=""></div>
        <div class="fsp-lightbox__controls">
          <button type="button" aria-label="Предыдущее фото" title="Назад" data-fsp-prev>←</button>
          <button type="button" aria-label="Следующее фото" title="Вперёд" data-fsp-next>→</button>
        </div>`;
      document.body.append(dialog);

      const canvas = dialog.querySelector('.fsp-lightbox__canvas');
      const zoom = dialog.querySelector('[data-fsp-zoom]');
      slide = canvas.querySelector('img');
      caption = dialog.querySelector('p');
      controls = dialog.querySelector('.fsp-lightbox__controls');
      zoom.addEventListener('click', () => {
        const expanded = dialog.classList.toggle('is-zoomed');
        zoom.setAttribute('aria-pressed', String(expanded));
        zoom.setAttribute('aria-label', expanded ? 'Уменьшить изображение' : 'Увеличить изображение');
        if (!expanded) canvas.scrollTo(0, 0);
      });
      dialog.querySelector('[data-fsp-close]').addEventListener('click', () => dialog.close());
      dialog.querySelector('[data-fsp-prev]').addEventListener('click', () => show(index - 1));
      dialog.querySelector('[data-fsp-next]').addEventListener('click', () => show(index + 1));
      dialog.addEventListener('keydown', (event) => {
        if (gallery.length < 2) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          show(index + (event.key === 'ArrowLeft' ? -1 : 1));
          event.preventDefault();
        }
      });
      canvas.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch') swipeStart = event.clientX;
      }, { passive: true });
      canvas.addEventListener('pointerup', (event) => {
        if (swipeStart === undefined || event.pointerType !== 'touch') return;
        const distance = event.clientX - swipeStart;
        swipeStart = undefined;
        if (gallery.length > 1 && Math.abs(distance) >= 55 && !dialog.classList.contains('is-zoomed')) {
          show(index + (distance > 0 ? -1 : 1));
        }
      }, { passive: true });
      canvas.addEventListener('pointercancel', () => { swipeStart = undefined; }, { passive: true });
      dialog.addEventListener('close', () => {
        slide.removeAttribute('src');
        if (openFrom && openFrom.isConnected) openFrom.focus();
      });
      return dialog;
    }

    document.querySelectorAll('[data-fsp-shot]').forEach((link) => {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        gallery = [...link.closest('[data-fsp-gallery]').querySelectorAll('[data-fsp-shot]')];
        lightbox ||= buildLightbox();
        openFrom = link;
        controls.hidden = gallery.length < 2;
        show(gallery.indexOf(link));
        lightbox.showModal();
      });
    });
  }

  const enquiry = document.querySelector('[data-fsp-enquiry]');
  if (enquiry) {
    document.querySelectorAll('[data-fsp-request]').forEach((link) => {
      link.addEventListener('click', () => { enquiry.elements.namedItem('request').value = link.dataset.fspRequest; });
    });
    enquiry.addEventListener('submit', (event) => {
      event.preventDefault();
      const values = new FormData(enquiry);
      const project = values.get('project');
      const variant = values.get('variant');
      const subject = [values.get('request'), project, variant].filter(Boolean).join(' · ');
      const body = [
        `Проект: ${project}`, variant ? `Вариант: ${variant}` : '', `Запрос: ${values.get('request')}`,
        `Имя: ${values.get('name')}`, `Телефон: ${values.get('phone')}`,
        values.get('message') ? `Комментарий: ${values.get('message')}` : '',
      ].filter(Boolean).join('\r\n');
      document.querySelector('.fsp-form-status').textContent =
        'Черновик готов. Проверьте почтовое приложение и отправьте письмо.';
      window.location.href = `${enquiry.getAttribute('action')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
