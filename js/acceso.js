/* Acceso y avisos de SMARTFINANCE. No envía ni almacena contraseñas. */
(() => {
  'use strict';
  const main = document.querySelector('main');
  if (!main) return;
  const notice = document.getElementById('aviso-accion');
  const form = document.getElementById('formulario-sesion');
  const email = document.getElementById('correo');
  const password = document.getElementById('contrasena');
  const demoKey = 'smartfinance.demo.nombre';

  function announce(message, source) {
    const dialog = source?.closest('dialog');
    let target = notice;
    if (dialog) {
      target = dialog.querySelector('.action-notice');
      if (!target) {
        target = document.createElement('p');
        target.className = 'action-notice';
        target.setAttribute('role', 'alert');
        target.tabIndex = -1;
        dialog.append(target);
      }
    }
    target.hidden = false;
    target.textContent = message;
    if (form && !dialog) {
      const link = document.createElement('a');
      link.href = 'panel-principal.html';
      link.className = 'notice-demo-link';
      link.textContent = 'Ver la demostración';
      target.append(' ', link);
    }
    target.focus();
    target.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }

  function clearField(field) {
    field.removeAttribute('aria-invalid');
    const error = document.getElementById('error-' + field.id);
    if (error) { error.hidden = true; error.textContent = ''; }
  }
  function fieldError(field, message) {
    const error = document.getElementById('error-' + field.id);
    field.setAttribute('aria-invalid', 'true');
    error.textContent = message;
    error.hidden = false;
  }

  // El botón de demostración siempre permite recorrer la interfaz.
  document.querySelectorAll('[data-demo-access]').forEach(button => {
    button.addEventListener('click', () => {
      const name = document.getElementById('nombre-demostracion')?.value.trim().slice(0, 80) || 'Visitante';
      try { sessionStorage.setItem(demoKey, name); } catch { /* El recorrido también funciona sin almacenamiento. */ }
      window.location.assign(new URL('panel-principal.html', window.location.href).href);
    });
  });
  let demoName = null;
  try { demoName = sessionStorage.getItem(demoKey); } catch { /* No se requiere almacenamiento para ver las pantallas. */ }
  if (demoName) {
    document.querySelectorAll('[data-profile-name]').forEach(element => { element.textContent = demoName; });
    document.querySelectorAll('[data-welcome]').forEach(element => { element.textContent = '¡Hola, ' + demoName + '! Estás viendo la demostración de tus finanzas.'; });
    document.querySelectorAll('.user-menu').forEach(link => { link.setAttribute('aria-label', 'Perfil de demostración de ' + demoName); });
  }

  if (form) {
    form.noValidate = true;
    const submit = form.querySelector('button[type=submit]');
    submit.disabled = false;
    submit.dataset.accessAction = 'login';
    [email, password].forEach(field => field.addEventListener('input', () => clearField(field)));
    form.addEventListener('submit', event => {
      event.preventDefault();
      [email, password].forEach(clearField);
      let firstInvalid = null;
      if (!email.value.trim()) {
        fieldError(email, 'Escribe tu correo electrónico.'); firstInvalid = email;
      } else if (email.validity.typeMismatch) {
        fieldError(email, 'Escribe un correo válido, por ejemplo nombre@correo.com.'); firstInvalid = email;
      }
      if (!password.value) {
        fieldError(password, 'Escribe tu contraseña.'); firstInvalid ||= password;
      }
      if (firstInvalid) {
        notice.hidden = false;
        notice.textContent = 'No se pudo continuar. Revisa los campos señalados.';
        firstInvalid.focus();
        return;
      }
      if (!navigator.onLine) {
        announce('No hay conexión a internet. Revisa tu conexión. El acceso con correo de SMARTFINANCE todavía no está habilitado; puedes recorrer la demostración.', submit);
        return;
      }
      announce('No se pudo iniciar sesión: el acceso con correo de SMARTFINANCE todavía no está habilitado. Tu correo y tu contraseña no se han enviado ni guardado. Usa «Entrar a la demostración» para ver las pantallas.', submit);
    });
    const google = document.querySelector('#acceso-google button');
    google.disabled = false;
    google.dataset.accessAction = 'google';
    google.addEventListener('click', () => announce('No se puede acceder con Google: este método de ingreso aún no está configurado en SMARTFINANCE. Puedes entrar a la demostración sin una cuenta.', google));
    const show = document.getElementById('mostrar-contrasena');
    show.disabled = false;
    show.dataset.accessAction = 'show-password';
    show.setAttribute('aria-label', 'Mostrar contraseña');
    show.addEventListener('click', () => {
      const visible = password.type === 'password';
      password.type = visible ? 'text' : 'password';
      show.textContent = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
      show.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
      show.setAttribute('aria-pressed', String(visible));
    });
    const recover = document.getElementById('recuperar-contrasena');
    recover.disabled = false;
    recover.dataset.accessAction = 'recover';
    recover.addEventListener('click', () => announce('La recuperación de contraseña todavía no está habilitada en SMARTFINANCE. No se ha enviado ningún correo. Puedes usar la demostración mientras se conecta el servicio de cuentas.', recover));
    document.querySelector('[data-register]').addEventListener('click', event => {
      event.preventDefault();
      announce('El registro de cuentas todavía no está habilitado en SMARTFINANCE. Puedes entrar a la demostración sin registrarte.', event.currentTarget);
    });
    const showHashMessage = () => {
      if (location.hash === '#acceso-google') google.click();
      if (location.hash === '#registro') document.querySelector('[data-register]').click();
    };
    window.addEventListener('hashchange', showHashMessage);
    showHashMessage();
  }

  function unavailable(button) {
    const label = (button.getAttribute('aria-label') || button.textContent).trim();
    if (/guardar perfil/i.test(label)) return 'El perfil no se ha guardado: el almacenamiento de perfiles todavía no está conectado. No se enviaron tus datos. Puedes volver al panel de demostración.';
    if (/guardar movimiento/i.test(label)) return 'El movimiento no se ha guardado: el almacenamiento de movimientos todavía no está conectado. Los valores que ves en el panel siguen siendo datos de ejemplo.';
    if (/notificaciones/i.test(label)) return 'Las notificaciones todavía no están habilitadas. No se han programado ni enviado avisos.';
    if (/categorías/i.test(label)) return 'La gestión de categorías todavía no está habilitada. Puedes ver las categorías de ejemplo en los movimientos y presupuestos.';
    if (/google/i.test(label)) return 'El acceso con Google todavía no está configurado. Abre Iniciar sesión para entrar a la demostración.';
    if (/exportar|descargar/i.test(label)) return 'La descarga todavía no está habilitada. No se ha generado ningún archivo.';
    if (/filtro|buscar/i.test(label)) return 'Los filtros todavía no están conectados. Se siguen mostrando los movimientos de ejemplo.';
    return 'La acción «' + label + '» todavía no está habilitada en esta demostración. No se ha realizado ningún cambio.';
  }
  // Las acciones pendientes dan una explicación en lugar de quedarse inmóviles.
  document.querySelectorAll('button[disabled]:not(.sr-only)').forEach(button => {
    if (button.dataset.accessAction) return;
    button.disabled = false;
    button.dataset.unavailable = 'true';
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-unavailable]');
    if (!button) return;
    event.preventDefault();
    announce(unavailable(button), button);
  });
  document.querySelectorAll('form:not(#formulario-sesion)').forEach(other => {
    other.addEventListener('submit', event => {
      event.preventDefault();
      const button = other.querySelector('button[type=submit]');
      if (button) announce(unavailable(button), button);
    });
  });
})();
