(() => {
  'use strict';

  document.querySelectorAll('[data-fsp-mode]').forEach((photo) => {
    const controls = photo.querySelector('.fsp-mode__switch');
    const choices = [...controls.querySelectorAll('[data-fsp-view]')];
    const day = photo.querySelector('.fsp-mode__layer');
    const night = photo.querySelector('.fsp-mode__night');
    const template = photo.querySelector('[data-fsp-night]');
    const status = photo.querySelector('[data-fsp-mode-status]');
    let activeChoice = choices[0];
    let nightReady;

    function loadNight() {
      if (!nightReady) {
        const image = template.content.firstElementChild.cloneNode(true);
        image.loading = 'eager';
        night.append(image);
        nightReady = image.decode().then(() => true, () => {
          image.remove();
          nightReady = undefined;
          return false;
        });
      }
      return nightReady;
    }

    async function select(choice) {
      const mode = choice.dataset.fspView;
      const isNight = mode === 'night';
      activeChoice = choice;
      status.textContent = '';
      if (isNight) {
        controls.dataset.loading = '';
        const loaded = await loadNight();
        delete controls.dataset.loading;
        if (activeChoice !== choice) return;
        if (!loaded) {
          status.textContent = 'Ночной вид не загрузился. Повторите попытку.';
          return;
        }
      }
      photo.dataset.fspMode = mode;
      day.setAttribute('aria-hidden', String(isNight));
      night.setAttribute('aria-hidden', String(!isNight));
      choices.forEach((button) => {
        button.setAttribute('aria-pressed', String(button === choice));
      });
    }

    controls.hidden = false;
    choices[1].addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') loadNight();
    });
    choices.forEach((choice) => choice.addEventListener('click', () => select(choice)));
    controls.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const target = choices[event.key === 'ArrowLeft' || event.key === 'Home' ? 0 : 1];
      select(target);
      target.focus();
      event.preventDefault();
    });
  });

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
      const subject = `${values.get('request')} · ${project}`;
      const body = [
        `Проект: ${project}`, `Запрос: ${values.get('request')}`,
        `Имя: ${values.get('name')}`, `Телефон: ${values.get('phone')}`,
        values.get('message') ? `Комментарий: ${values.get('message')}` : '',
      ].filter(Boolean).join('\r\n');
      document.querySelector('.fsp-form-status').textContent =
        'Черновик готов. Проверьте почтовое приложение и отправьте письмо.';
      window.location.href = `${enquiry.getAttribute('action')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
