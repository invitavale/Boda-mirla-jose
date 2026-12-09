/* Boda Mirla & José · extras de la confirmación (Invitavale) y efectos de scroll.
 * La confirmación la dibuja y la guarda el script compartido invitavale-rsvp.js.
 * Aquí solo se agregan los campos de nombres: se envían dentro del mensaje
 * ("Asistirán: Ana Pérez, Luis Gómez") para que se vean en el panel. */
(function () {
  'use strict';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- 1. Nombres de quienes asisten ---------- */
  var caja = document.getElementById('iv-rsvp');
  var guardados = [];

  function invitado() { return window.InvitavaleRSVP ? window.InvitavaleRSVP.invitado : null; }
  function cantidad() { var o = caja.querySelector('[data-f="cant"]'); return o ? (parseInt(o.textContent, 10) || 1) : 0; }

  // Cuántos nombres pedir según el formulario que esté en pantalla
  function nombresNecesarios() {
    if (caja.querySelector('[data-x="si"]')) {          // enlace personal con más de 1 lugar
      return { n: cantidad(), tipo: 'personal' };
    }
    if (caja.querySelector('[data-x="general"]')) {     // sin enlace personal: acompañantes
      var no = caja.querySelector('input[name="iv-asiste"][value="no"]');
      if (no && no.checked) return { n: 0, tipo: 'general' };
      return { n: Math.max(0, cantidad() - 1), tipo: 'general' };
    }
    return { n: 0, tipo: '' };
  }

  function actualizarNombres() {
    if (!caja) return;
    var req = nombresNecesarios();
    var box = caja.querySelector('.iv-nombres');
    if (box) box.querySelectorAll('input').forEach(function (i, k) { guardados[k] = i.value; });
    if (!req.n) { if (box) box.remove(); return; }
    var ta = caja.querySelector('textarea[data-f="msg"]');
    if (!ta) return;
    if (box && box.getAttribute('data-n') === String(req.n) && box.getAttribute('data-t') === req.tipo) return;
    if (!box) { box = document.createElement('div'); box.className = 'iv-nombres'; ta.parentNode.insertBefore(box, ta); }
    box.setAttribute('data-n', req.n); box.setAttribute('data-t', req.tipo);
    var g = invitado();
    var titulo = req.tipo === 'personal'
      ? (req.n > 1 ? 'Nombres de quienes asistirán' : 'Nombre de quien asistirá')
      : (req.n > 1 ? 'Nombres de tus acompañantes' : 'Nombre de tu acompañante');
    var h = '<p class="iv-h">' + titulo + '</p>';
    for (var k = 0; k < req.n; k++) {
      var def = guardados[k] != null ? guardados[k] : (req.tipo === 'personal' && k === 0 && g ? g.nombre : '');
      h += '<input type="text" class="iv-nombre" maxlength="80" autocomplete="off" placeholder="Nombre y apellido' + (req.n > 1 ? ' · persona ' + (k + 1) : '') + '" value="' + esc(def) + '">';
    }
    box.innerHTML = h;
  }

  // En la confirmación: el saludo "Hola, Nombre · Hemos reservado X lugares" se muestra como boleto de pase
  function boletoEnConfirmacion() {
    if (!caja || caja.querySelector('.tk-rsvp')) return;
    var hola = caja.querySelector('.iv-hola');
    var g = invitado();
    if (!hola || !g || hola.textContent.indexOf('Hola, ') !== 0) return;
    var nombre = hola.textContent.slice(6).trim();
    var pases = g.pases || 1;
    var t = document.createElement('div');
    t.className = 'guest-section tk tk-rsvp';
    t.innerHTML = '<span class="tk-muesca tk-izq" aria-hidden="true"></span><span class="tk-muesca tk-der" aria-hidden="true"></span>' +
      '<p class="guest-title">Pase de invitado</p><span class="tk-linea" aria-hidden="true"></span>' +
      '<div class="guest-greeting"><span class="guest-name">' + esc(nombre) + '</span></div>' +
      '<div class="tk-corte" aria-hidden="true"></div>' +
      '<div class="tk-sello"><div class="guest-badge">' + pases + '</div><span class="tk-lugares">' + (pases === 1 ? 'lugar' : 'lugares') + '</span></div>' +
      '<p class="tk-fecha">20 · 02 · 2027</p>';
    hola.parentNode.insertBefore(t, hola);
    hola.style.display = 'none';
    var sub = hola.nextElementSibling;
    if (sub && sub.classList.contains('iv-sub')) {
      var resto = sub.textContent.replace(/^Hemos reservado[^.]*\.\s*/, '').trim();
      if (resto) sub.textContent = resto; else sub.style.display = 'none';
    }
  }

  // En la confirmación no se muestra el nombre del invitado (ya sale en el boleto de arriba)
  function ocultarSaludo() {
    if (!caja) return;
    var hola = caja.querySelector('.iv-hola');
    if (!hola || hola.style.display === 'none' || hola.textContent.indexOf('Hola, ') !== 0) return;
    hola.style.display = 'none';
    var sub = hola.nextElementSibling;
    if (sub && sub.classList.contains('iv-sub')) {
      var resto = sub.textContent.replace(/^Hemos reservado[^.]*\.\s*/, '').trim();
      if (resto) sub.textContent = resto; else sub.style.display = 'none';
    }
  }

  if (caja) {
    // Cada vez que el script compartido redibuja o cambia la cantidad
    new MutationObserver(function () { ocultarSaludo(); actualizarNombres(); })
      .observe(caja, { childList: true, subtree: true, characterData: true });
    caja.addEventListener('change', function (e) { if (e.target.name === 'iv-asiste') actualizarNombres(); });

    // Antes de que el script envíe: valida los nombres y los pone al inicio del mensaje
    caja.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var x = b.getAttribute('data-x');
      if (x !== 'si' && x !== 'general') return;
      var inputs = caja.querySelectorAll('.iv-nombres input');
      if (!inputs.length) return;
      var nombres = Array.prototype.map.call(inputs, function (i) { return i.value.trim(); });
      var err = caja.querySelector('[data-f="err"]');
      if (nombres.some(function (n) { return n.length < 2; })) {
        e.stopImmediatePropagation(); e.preventDefault();
        if (err) err.textContent = 'Escribe el nombre de cada persona que asistirá.';
        var vacio = Array.prototype.filter.call(inputs, function (i) { return i.value.trim().length < 2; })[0];
        if (vacio) vacio.focus();
        return;
      }
      var ta = caja.querySelector('textarea[data-f="msg"]');
      if (!ta) return;
      var original = ta.value;
      var etiqueta = x === 'general' ? 'Acompañantes: ' : 'Asistirán: ';
      ta.value = etiqueta + nombres.join(', ') + (original.trim() ? '\nMensaje: ' + original.trim() : '');
      setTimeout(function () { ta.value = original; }, 0); // el script ya leyó el mensaje
    }, true);
  }

  /* ---------- 2. Saludo con el nombre del enlace personal (?i=CODIGO) ---------- */
  document.addEventListener('invitavale:listo', function (e) {
    var g = e.detail;
    var section = document.getElementById('guestSection');
    if (!g || !section) return;
    var badge = document.getElementById('guestBadge');
    var sub = document.getElementById('guestSubtitle');
    var greet = document.getElementById('guestGreeting');
    badge.textContent = g.pases;
    sub.style.display = 'none';
    greet.innerHTML = '';
    var s = document.createElement('span'); s.className = 'guest-name color-1'; s.textContent = g.nombre; greet.appendChild(s);
    section.style.display = 'block';
  });

  // "lugar" o "lugares" según el número del sello del boleto
  var badgeEl = document.getElementById('guestBadge'), lugaresEl = document.getElementById('guestLugares');
  function plural() { if (badgeEl && lugaresEl) lugaresEl.textContent = (badgeEl.textContent.trim() === '1') ? 'lugar' : 'lugares'; }
  if (badgeEl) { new MutationObserver(plural).observe(badgeEl, { childList: true, characterData: true, subtree: true }); plural(); }

  /* ---------- 3. Efectos al hacer scroll ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Barra dorada de progreso arriba
  var barra = document.createElement('div'); barra.className = 'fx-progreso'; document.body.appendChild(barra);
  var pend = false;
  function progreso() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    barra.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    pend = false;
  }
  window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(progreso); } }, { passive: true });
  progreso();

  if (reduce || !('IntersectionObserver' in window)) return;

  // Títulos, línea del tiempo, tarjetas e íconos entran con su propio efecto
  var grupos = [
    ['.content .section-title', 'fx-titulo'],
    ['.timeline .t-item', 'fx-lado'],
    ['.timeline .t-dot', 'fx-punto'],
    ['.party-card, .lugar-card', 'fx-tarjeta'],
    ['.party-icon img, .dress-ilus img, .regalo-medallon, .whatsapp-icon img, .lugar-ilus', 'fx-icono']
  ];
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('fx-on'); io.unobserve(en.target); } });
  }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
  grupos.forEach(function (g) {
    document.querySelectorAll(g[0]).forEach(function (el, i) {
      el.classList.add(g[1]);
      if (g[1] === 'fx-lado') el.classList.add(i % 2 ? 'fx-der' : 'fx-izq');
      if (g[1] === 'fx-tarjeta') el.style.transitionDelay = (i % 3) * 0.12 + 's';
      io.observe(el);
    });
  });
})();
