/* Navegación de la interfaz. Los datos financieros conservan el alcance del prototipo. */
(() => {
  'use strict';
  const sidebar = document.querySelector('.sidebar');
  const trigger = document.querySelector('.mobile-menu-button');
  if (!sidebar || !trigger || typeof HTMLDialogElement === 'undefined') return;

  const dialog = document.createElement('dialog');
  dialog.id = 'menu-movil';
  dialog.className = 'mobile-menu';
  dialog.setAttribute('aria-labelledby', 'titulo-menu-movil');
  dialog.innerHTML = '<div class="mobile-menu-heading"><h2 id="titulo-menu-movil">Explorar SmartFinance</h2><button type="button" class="mobile-menu-close" aria-label="Cerrar menú">✕</button></div>';
  const navigation = sidebar.querySelector('nav').cloneNode(true);
  navigation.setAttribute('aria-label', 'Todas las secciones');
  dialog.append(navigation);
  const extra = document.createElement('nav');
  extra.className = 'mobile-menu-extra';
  extra.setAttribute('aria-label', 'Accesos adicionales');
  extra.innerHTML = '<a href="index.html">Inicio de SmartFinance</a><a href="mapa-navegacion.html">Mapa de navegación</a><a href="completar-perfil.html">Mi perfil</a>';
  dialog.append(extra);
  document.body.append(dialog);
  const buttons = [trigger, ...document.querySelectorAll('[data-open-menu]')];
  for (const button of buttons) {
    button.setAttribute('aria-controls', dialog.id);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', event => {
      event.preventDefault();
      if (dialog.open) return;
      dialog.showModal();
      document.body.classList.add('mobile-menu-open');
      buttons.forEach(item => item.setAttribute('aria-expanded', 'true'));
    });
  }
  dialog.querySelector('.mobile-menu-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll('a[href], button:not([disabled])')].filter(item => item.getClientRects().length);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('mobile-menu-open');
    buttons.forEach(item => item.setAttribute('aria-expanded', 'false'));
  });
  // Un enlace a una sección de esta página también cierra el menú.
  dialog.querySelectorAll('a').forEach(link => link.addEventListener('click', () => dialog.close()));
  window.matchMedia('(max-width: 760px)').addEventListener('change', event => {
    if (!event.matches && dialog.open) dialog.close();
  });
  document.documentElement.classList.add('mobile-navigation-ready');
})();
