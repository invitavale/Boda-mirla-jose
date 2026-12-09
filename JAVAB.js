// Variables globales
let isPlaying = false;
let currentSlide = 0;
let totalSlides = 0;

// Animación de entrada del título "Primero nos casamos" en la portada
function revealHeroTitle() {
    document.body.classList.remove('hero-revealed');
    void document.body.offsetWidth; // reinicia la animación si se llama de nuevo
    document.body.classList.add('hero-revealed');
}

// Intro: sobre de dos puertas. El toque (en cualquier parte) abre el sobre
// y en ese mismo gesto arranca la música (así lo exigen iPhone y Android).
// Mientras las puertas se abren ya se ve la invitación detrás.
function setupIntroEnvelope() {
    const overlay = document.getElementById('introOverlay');
    if (!overlay) { enterInvitation(); return; }
    placeNewSeal();
    window.addEventListener('resize', placeNewSeal);
    let opened = false;
    document.documentElement.style.overflow = 'hidden';
    window.scrollTo(0, 0);

    function open() {
        if (opened) return;
        opened = true;
        startMusic();
        enterInvitation();
        overlay.classList.add('is-opening');
        setTimeout(function() {
            overlay.classList.add('is-hidden');
            document.documentElement.style.overflow = '';
            overlay.remove();
        }, 2000);
    }
    overlay.addEventListener('click', open);
    overlay.addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.key === ' ') open(); });
    overlay.tabIndex = 0;
}

function enterInvitation() {
    document.body.classList.add('invite-enter');
    revealHeroTitle();
    const mp = document.getElementById('musicPlayer');
    if (mp) mp.style.display = 'block';
}

// Música de fondo (archivo propio)
function startMusic() {
    const music = document.getElementById('bgMusic');
    if (!music) return;
    music.volume = 0.85;
    const p = music.play();
    if (p && p.then) {
        p.then(function() { isPlaying = true; updateMusicIcon(); })
         .catch(function() { isPlaying = false; updateMusicIcon(); });
    }
}

function setupMusic() {
    const music = document.getElementById('bgMusic');
    const toggle = document.getElementById('musicToggle');
    if (!music) return;
    music.addEventListener('play', function() { isPlaying = true; updateMusicIcon(); });
    music.addEventListener('pause', function() { isPlaying = false; updateMusicIcon(); });
    if (toggle) toggle.addEventListener('click', toggleMusic);
    // Pausar al salir de la pestaña y retomar al volver
    let wasPlaying = false;
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) { wasPlaying = !music.paused; music.pause(); }
        else if (wasPlaying) { music.play().catch(function() {}); }
    });
}

// Efecto elegante al hacer scroll: el contenido de cada sección aparece
// subiendo suavemente y enfocándose.
function setupScrollReveal() {
    if (!('IntersectionObserver' in window)) return;
    const items = document.querySelectorAll('.content section > *:not(.section-divider), .content .countdown-section > *, .content .bienvenida-section > *, .content .footer-verso, .content .footer-content');
    const io = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function(el) {
        const idx = Array.prototype.indexOf.call(el.parentNode.children, el);
        el.style.transitionDelay = Math.min(idx, 4) * 0.12 + 's';
        el.classList.add('reveal');
        io.observe(el);
    });
}

// Inicializar cuando el DOM esté listo
// Calendario del mes de la boda con el día marcado (semana de lunes a domingo).
// Para otra boda, basta con cambiar WEDDING_DATE.
const WEDDING_DATE = { anio: 2027, mes: 1, dia: 20 }; // mes: 0 = enero
function renderCalendar() {
    const grid = document.getElementById('calGrid');
    const titulo = document.getElementById('calMes');
    if (!grid) return;
    const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const { anio, mes, dia } = WEDDING_DATE;
    if (titulo) titulo.textContent = MESES[mes] + ' ' + anio;
    let html = ['L','M','M','J','V','S','D'].map(d => '<span class="cal-h">' + d + '</span>').join('');
    const offset = (new Date(anio, mes, 1).getDay() + 6) % 7;
    const total = new Date(anio, mes + 1, 0).getDate();
    for (let i = 0; i < offset; i++) html += '<span></span>';
    for (let d = 1; d <= total; d++) {
        html += d === dia
            ? '<span class="cal-d on" aria-current="date"><i>' + d + '</i></span>'
            : '<span class="cal-d">' + d + '</span>';
    }
    grid.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', function() {
    renderCalendar();
    initializeCountdown();
    initializeCarousel();
    initializeGuestGreeting();
    setupIntroEnvelope();

    setupMusic();
    setupScrollReveal();
    setupPhotoScrollFx();
});

// Fotos: se "abren" al entrar en pantalla y se mueven suave (parallax) al hacer scroll
function setupPhotoScrollFx() {
    const bands = document.querySelectorAll('.fx-banda');
    if (!bands.length) return;
    if (!('IntersectionObserver' in window)) { bands.forEach(b => b.classList.add('fx-in')); return; }
    const io = new IntersectionObserver(function(entries) {
        entries.forEach(function(e) {
            if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); }
        });
    }, { threshold: 0.18 });
    bands.forEach(b => io.observe(b));

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const imgs = Array.from(document.querySelectorAll('.foto-banda.fx-banda img'));
    let ticking = false;
    function update() {
        const vh = window.innerHeight;
        imgs.forEach(function(img) {
            const r = img.parentElement.getBoundingClientRect();
            if (r.bottom < 0 || r.top > vh) return;
            const progress = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1..1
            img.style.setProperty('--fx-y', (progress * -6).toFixed(2) + '%');
        });
        ticking = false;
    }
    window.addEventListener('scroll', function() {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
}



function toggleMusic() {
    const music = document.getElementById('bgMusic');
    if (!music) return;
    if (music.paused) { music.play().catch(function() {}); }
    else { music.pause(); }
}

function updateMusicIcon() {
    const volumeIcon = document.getElementById('volumeIcon');

    if (volumeIcon) {
        if (isPlaying) {
            volumeIcon.innerHTML = `
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#303C4F" stroke="#FFFFFF" stroke-width="1"></polygon>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.08" stroke="#303C4F" stroke-width="2"></path>
                <circle cx="6.5" cy="12" r="1" fill="#778AA9"/>
            `;
        } else {
            volumeIcon.innerHTML = `
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#303C4F" stroke="#FFFFFF" stroke-width="1"></polygon>
                <line x1="19" y1="9" x2="17" y2="11" stroke="#BDCADF" stroke-width="2"></line>
                <line x1="17" y1="9" x2="19" y2="11" stroke="#BDCADF" stroke-width="2"></line>
                <circle cx="6.5" cy="12" r="1" fill="#BDCADF"/>
            `;
        }
    }
}

// Countdown
function initializeCountdown() {
    const targetDate = new Date('2027-02-20T18:30:00-04:00').getTime();
    
    function updateCountdown() {
        const now = new Date().getTime();
        const difference = targetDate - now;
        
        if (difference > 0) {
            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((difference % (1000 * 60)) / 1000);
            
            document.getElementById('days').textContent = days.toString().padStart(2, '0');
            document.getElementById('hours').textContent = hours.toString().padStart(2, '0');
            document.getElementById('minutes').textContent = minutes.toString().padStart(2, '0');
            document.getElementById('seconds').textContent = seconds.toString().padStart(2, '0');
        } else {
            document.getElementById('days').textContent = '00';
            document.getElementById('hours').textContent = '00';
            document.getElementById('minutes').textContent = '00';
            document.getElementById('seconds').textContent = '00';
        }
    }
    
    updateCountdown();
    setInterval(updateCountdown, 1000);
}

// Carrusel
function initializeCarousel() {
    const track = document.getElementById('carouselTrack');
    const nextBtn = document.getElementById('nextBtn');
    const prevBtn = document.getElementById('prevBtn');

    if (!track) return;

    // calcular total dinámicamente
    const items = track.querySelectorAll('.carousel-item');
    totalSlides = items.length;
    const totalSlidesElement = document.getElementById('totalSlides');
    if (totalSlidesElement) totalSlidesElement.textContent = totalSlides;

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentSlide = (currentSlide + 1) % totalSlides;
            updateCarousel();
        });
    }
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
            updateCarousel();
        });
    }

    // Ajuste inicial para asegurar cálculo correcto tras el render
    updateCarousel();
    requestAnimationFrame(updateCarousel);
    setTimeout(updateCarousel, 200);

    // Auto-play del carrusel
    setInterval(() => {
        nextSlide();
    }, 2500);
}

function updateCarousel() {
    const track = document.getElementById('carouselTrack');
    if (track) {
        const items = track.querySelectorAll('.carousel-item');
        if (!items.length) return;
        const container = track.parentElement;

        // Temporarily reset transform to measure actual positions
        const previousTransform = track.style.transform;
        track.style.transform = 'none';

        const firstRect = items[0].getBoundingClientRect();
        const secondRect = items[1] ? items[1].getBoundingClientRect() : null;
        const stepWidth = Math.max(1, secondRect ? Math.round(secondRect.left - firstRect.left) : Math.round(firstRect.width));

        const containerWidth = Math.round(container.getBoundingClientRect().width);
        const visibleCount = Math.max(1, Math.floor((containerWidth + 1) / stepWidth));
        const maxIndex = Math.max(0, totalSlides - visibleCount);

        // Detecta si hay que dar la vuelta (de la última foto a la 1, o viceversa)
        let wrapped = false;
        if (currentSlide > maxIndex) { currentSlide = 0; wrapped = true; }
        if (currentSlide < 0) { currentSlide = maxIndex; wrapped = true; }

        const trackRect = track.getBoundingClientRect();
        const baseLeft = Math.round(firstRect.left - trackRect.left);
        const translateXpx = -Math.round(baseLeft + (currentSlide * stepWidth));

        if (wrapped) {
            // Al dar la vuelta, salta directo a la foto 1 sin animar el regreso
            // (evita el efecto de "devolverse" deslizando hacia atrás por todas las fotos)
            const prevTransition = track.style.transition;
            track.style.transition = 'none';
            track.style.transform = `translateX(${translateXpx}px)`;
            void track.offsetWidth; // fuerza reflow para aplicar el salto sin animación
            track.style.transition = prevTransition || '';
        } else {
            // Apply transform
            track.style.transform = `translateX(${translateXpx}px)`;
        }
        // console.log('Carousel moved to slide:', { currentSlide, visibleCount, maxIndex, translateXpx, stepWidth, baseLeft });
    }
    updateSlideCounter();
    markCenterCarouselItem();
}

function nextSlide() {
    currentSlide++;
    updateCarousel();
}

function previousSlide() {
    currentSlide--;
    updateCarousel();
}

function updateSlideCounter() {
    const currentSlideElement = document.getElementById('currentSlide');
    const totalSlidesElement = document.getElementById('totalSlides');
    if (currentSlideElement) currentSlideElement.textContent = (currentSlide + 1);
    if (totalSlidesElement) totalSlidesElement.textContent = totalSlides;
}

// Mark center carousel item on desktop
function markCenterCarouselItem() {
    const track = document.getElementById('carouselTrack');
    if (!track) return;
    const items = Array.from(track.querySelectorAll('.carousel-item'));
    if (!items.length) return;
    items.forEach(it => it.classList.remove('is-center'));

    const firstItem = items[0];
    const container = track.parentElement;
    const itemWidth = firstItem.getBoundingClientRect().width;
    const containerWidth = container.getBoundingClientRect().width;
    const visibleCount = Math.max(1, Math.floor(containerWidth / itemWidth));

    const centerIndex = (currentSlide + Math.floor(visibleCount / 2)) % items.length;
    items[centerIndex].classList.add('is-center');
}

// Hook into carousel updates
const _origUpdateCarousel = typeof updateCarousel === 'function' ? updateCarousel : null;
if (_origUpdateCarousel) {
    window.updateCarousel = function() {
        _origUpdateCarousel();
        markCenterCarouselItem();
    };
}

window.addEventListener('resize', markCenterCarouselItem);

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(markCenterCarouselItem, 200);
});

// Funciones de los botones
// Nota: esta es una plantilla de ejemplo, así que los botones de
// "¿Cómo llegar?", "Subir Fotos" y "Confirmar Asistencia" no llevan a
// ningún enlace real todavía. Cuando se use para una boda real, basta con
// reemplazar cada URL de ejemplo por el enlace definitivo (Google Maps,
// álbum de fotos compartido, formulario de RSVP, etc.).
function openLocation(location) {
    const urls = {
        // Ceremonia y recepción en el mismo lugar
        ceremony: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Ihanna Prestige, Plaza Xoho Luxury Center, Calle Club de Leones 146, Ensanche Ozama, Santo Domingo Este'),
        reception: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Ihanna Prestige, Plaza Xoho Luxury Center, Calle Club de Leones 146, Ensanche Ozama, Santo Domingo Este')
    };
    const url = urls[location];
    if (url) {
        window.open(url, '_blank', 'noopener');
    }
}

// Álbum compartido de Google Fotos (antes: https://photos.app.goo.gl/p9PGQHWrvLG1Bpj28)
// PENDIENTE: álbum compartido de Mirla y Jose
const PHOTO_ALBUM_URL = 'https://photos.google.com/';

function sharePhotos() {
    // Plantilla de muestra: el botón no abre nada
}

// Código de vestimenta: imagen flotante (vive en regalo-modal.js)
function showDressCode() {
    if (window.openDressCodeModal) window.openDressCodeModal();
}

function showTips() {
    const modal = document.getElementById('tipsModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeTipsModal() {
    const modal = document.getElementById('tipsModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Regalos: el modal (datos bancarios / mesa de regalos) vive en regalo-modal.js
function showGifts() {
    if (window.openGiftModal) window.openGiftModal();
}

// Confirmación de asistencia (Google Form)
// (antes: https://docs.google.com/forms/d/e/1FAIpQLSdIYoM33yAkMmS4DZCRVmO9_IE0gZT4eEw8cV0r2PgWlYE0Ag/viewform?usp=header)
function confirmAttendance() {
    // Plantilla de muestra: el botón no abre nada
}

// Sistema de Toast
function showToast(title, message) {
    const toast = document.getElementById('toast');
    const toastContent = document.getElementById('toastContent');
    
    toastContent.innerHTML = `
        <h4 style="font-weight: 700; color: #FFFFFF; margin-bottom: 0.35rem; letter-spacing: 0.2px;">${title}</h4>
        <p style="color: #DDDDDD;">${message}</p>
    `;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Nota: el efecto de portada ahora se logra 100% con CSS (hero fijo detrás
// del contenido, ver .hero-section y .content en CCSB.css), igual que en
// boda100L. Ya no hace falta mover nada por JS en el scroll.

// Saludo personalizado por invitado/familia, leído desde la URL.
// Formatos soportados:
//   ?invitados=Juan Arias,Yerianny Arias,Valery Arias
//   ?familia=Arias
function initializeGuestGreeting() {
    const params = new URLSearchParams(window.location.search);
    const invitadosParam = params.get('invitados');
    const familiaParam = params.get('familia');

    const section = document.getElementById('guestSection');
    const badge = document.getElementById('guestBadge');
    const subtitle = document.getElementById('guestSubtitle');
    const greeting = document.getElementById('guestGreeting');
    if (!section || !badge || !subtitle || !greeting) return;

    let names = [];

    if (invitadosParam) {
        names = invitadosParam.split(',').map(n => decodeURIComponent(n.trim())).filter(Boolean);
    } else if (familiaParam) {
        names = [`Familia ${familiaParam.trim()}`];
    }

    if (names.length === 0) return;

    // Acompañantes extra del enlace (?acomp=N) y total de lugares en el sello del boleto
    const acomp = Math.max(0, parseInt(params.get('acomp'), 10) || 0);
    badge.textContent = names.length + acomp;

    // Subtítulo: "y N acompañante(s)" cuando el enlace trae ?acomp=
    const companions = acomp;
    if (companions > 0) {
        subtitle.textContent = `y ${companions} acompañante${companions > 1 ? 's' : ''}`;
        subtitle.style.display = 'block';
    } else {
        subtitle.style.display = 'none';
    }

    // Limpiar contenido previo
    greeting.innerHTML = '';

    names.forEach((name, index) => {
        const nameSpan = document.createElement('span');
        const colorIndex = (index % 4) + 1;
        nameSpan.className = `guest-name color-${colorIndex}`;
        nameSpan.textContent = name;
        greeting.appendChild(nameSpan);
    });

    section.style.display = 'block';
}

// Forzar limpieza de caches en clientes antiguos
(function() {
  function clearCaches() {
    if ('caches' in window) {
      caches.keys().then(keys => keys.forEach(k => caches.delete(k))).catch(() => {});
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => {
        regs.forEach(reg => reg.unregister());
      }).catch(() => {});
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', clearCaches);
  } else {
    clearCaches();
  }
})();


// Sello M&J nuevo: se coloca exactamente encima del sello que trae la imagen
// de las puertas (centro en y=815 de 1671 px, radio ~160 px), sea cual sea el
// tamaño de la pantalla (las puertas usan object-fit: cover).
function placeNewSeal() {
    document.querySelectorAll('.puerta').forEach(function(door) {
        const base = door.querySelector('img:not(.sello-nuevo)');
        const seal = door.querySelector('.sello-nuevo');
        if (!base || !seal) return;
        const iw = base.naturalWidth || 470, ih = base.naturalHeight || 1671;
        const dw = door.clientWidth, dh = door.clientHeight;
        const scale = Math.max(dw / iw, dh / ih);
        const y = dh / 2 + (815 - ih / 2) * scale;
        seal.style.top = y + 'px';
        seal.style.width = Math.round(2 * 185 * scale) + 'px';
    });
}
document.querySelectorAll('.puerta img:not(.sello-nuevo)').forEach(function(img) {
    if (!img.complete) img.addEventListener('load', placeNewSeal);
});
