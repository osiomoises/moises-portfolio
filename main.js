/* ============================================
   Navigation scroll effect
   ============================================ */
const nav = document.querySelector('.nav');
if (nav) {
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });
}

/* ============================================
   Scroll-triggered fade-ins
   ============================================ */
const fadeEls = document.querySelectorAll('.fade-in');
if (fadeEls.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  fadeEls.forEach(el => observer.observe(el));
}

/* ============================================
   Lightbox
   ============================================ */
const LB_ICONS = {
  zoomIn:  `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="6.5" r="5"/><line x1="10.5" y1="10.5" x2="15" y2="15"/><line x1="6.5" y1="4" x2="6.5" y2="9"/><line x1="4" y1="6.5" x2="9" y2="6.5"/></svg>`,
  zoomOut: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="6.5" r="5"/><line x1="10.5" y1="10.5" x2="15" y2="15"/><line x1="4" y1="6.5" x2="9" y2="6.5"/></svg>`,
  close:   `<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="1" y1="1" x2="12" y2="12"/><line x1="12" y1="1" x2="1" y2="12"/></svg>`,
};

class Lightbox {
  constructor() {
    this.images = [];
    this.current = 0;
    this.zoomed = false;
    this.el = null;
    this.init();
  }

  init() {
    this.el = document.getElementById('lightbox');
    if (!this.el) return;

    this.imgEl   = this.el.querySelector('.lightbox__img');
    this.wrap    = this.el.querySelector('.lightbox__image-wrap');
    this.content = this.el.querySelector('.lightbox__content');
    this.backdrop = this.el.querySelector('.lightbox__backdrop');
    this.prevBtn  = this.el.querySelector('[data-lb-prev]');
    this.nextBtn  = this.el.querySelector('[data-lb-next]');
    this.zoomBtn  = this.el.querySelector('.lightbox__zoom-btn');
    this.closeBtn = this.el.querySelector('.lightbox__close');

    if (this.zoomBtn)  this.zoomBtn.innerHTML  = LB_ICONS.zoomIn;
    if (this.closeBtn) this.closeBtn.innerHTML = LB_ICONS.close;

    this.closeBtn?.addEventListener('click', () => this.close());
    this.backdrop?.addEventListener('click', () => this.close());
    this.prevBtn?.addEventListener('click',  () => this.step(-1));
    this.nextBtn?.addEventListener('click',  () => this.step(1));
    this.zoomBtn?.addEventListener('click',  () => this.toggleZoom());

    // Clicking the image toggles zoom in both directions
    this.imgEl?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleZoom();
    });

    // Clicking the dark area around the image in Stage 2 closes.
    // Only fires when zoomed — in Stage 1 the backdrop handles it.
    this.content?.addEventListener('click', (e) => {
      if (this.zoomed && e.target === this.content) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (!this.el.classList.contains('active')) return;
      if (e.key === 'Escape') this.close();
      if (!this.zoomed && e.key === 'ArrowLeft')  this.step(-1);
      if (!this.zoomed && e.key === 'ArrowRight') this.step(1);
    });

    // Gallery images (data-lightbox) — all triggers on the page share one sequence
    const galleryTriggers = document.querySelectorAll('[data-lightbox]');
    const galleryImages = [...galleryTriggers].map(trigger => (
      { src: trigger.dataset.lightbox, alt: trigger.dataset.lightboxAlt || '' }
    ));
    galleryTriggers.forEach((trigger, i) => {
      trigger.addEventListener('click', () => this.open(galleryImages, i));
    });

    // Solo images (data-lightbox-solo) — open in isolation, no prev/next
    document.querySelectorAll('[data-lightbox-solo]').forEach(trigger => {
      trigger.addEventListener('click', () => {
        this.open([{ src: trigger.dataset.lightboxSolo, alt: trigger.dataset.lightboxAlt || '' }], 0);
      });
    });

    // Image grids — each grid is its own scoped sequence
    document.querySelectorAll('.cs-image-grid').forEach(grid => {
      const imgs = [...grid.querySelectorAll('img')];
      const images = imgs.map(img => ({ src: img.src, alt: img.alt }));
      imgs.forEach((img, i) => {
        img.addEventListener('click', () => this.open(images, i));
      });
    });

    // Carousels — each carousel is its own scoped sequence, independent of other carousels
    document.querySelectorAll('.cs-carousel').forEach(carousel => {
      const imgs = [...carousel.querySelectorAll('.cs-carousel__slide img')];
      const images = imgs.map(img => ({ src: img.src, alt: img.alt }));
      imgs.forEach((img, i) => {
        img.addEventListener('click', () => this.open(images, i));
      });
    });
  }

  toggleZoom() {
    this.zoomed = !this.zoomed;
    this.el.classList.toggle('is-zoomed', this.zoomed);
    if (this.zoomBtn) {
      this.zoomBtn.innerHTML = this.zoomed ? LB_ICONS.zoomOut : LB_ICONS.zoomIn;
      this.zoomBtn.setAttribute('aria-label', this.zoomed ? 'Zoom out' : 'Zoom in');
    }
    if (this.zoomed) {
      // Double RAF: first lets the browser apply the new CSS (overflow, max constraints
      // removed), second reads the settled layout dimensions before scrolling.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        this.el.scrollTo({
          left: (this.el.scrollWidth  - this.el.clientWidth)  / 2,
          top:  (this.el.scrollHeight - this.el.clientHeight) / 2,
        });
      }));
    } else {
      // Reset scroll so Stage 1 re-opens cleanly if revisited.
      this.el.scrollLeft = 0;
      this.el.scrollTop  = 0;
    }
  }

  open(images, index) {
    if (!this.el) return;
    this.zoomed = false;
    this.el.classList.remove('is-zoomed');
    if (this.zoomBtn) this.zoomBtn.innerHTML = LB_ICONS.zoomIn;
    this.images  = images;
    this.current = index;
    this.render();
    this.el.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.el.classList.remove('active', 'is-zoomed');
    this.zoomed = false;
    if (this.zoomBtn) this.zoomBtn.innerHTML = LB_ICONS.zoomIn;
    document.body.style.overflow = '';
  }

  step(dir) {
    this.current = (this.current + dir + this.images.length) % this.images.length;
    this.render();
  }

  render() {
    if (this.imgEl && this.images[this.current]) {
      this.imgEl.src = this.images[this.current].src;
      this.imgEl.alt = this.images[this.current].alt;
    }
    const multi = this.images.length > 1;
    if (this.prevBtn) this.prevBtn.style.display = multi ? '' : 'none';
    if (this.nextBtn) this.nextBtn.style.display = multi ? '' : 'none';
  }
}

/* ============================================
   Project card lightbox triggers
   ============================================ */
function initProjectCards() {
  document.querySelectorAll('.project-card').forEach(card => {
    const img = card.querySelector('img');
    const btn = card.querySelector('.project-card__expand-btn');
    if (!img) return;

    const src = img.src;
    const alt = img.alt;

    const handler = (e) => {
      e.stopPropagation();
      const lb = window.__lightbox;
      if (lb) lb.open([{ src, alt }], 0);
    };

    btn?.addEventListener('click', handler);
  });
}

/* ============================================
   Carousel
   ============================================ */
class Carousel {
  constructor(el) {
    this.el = el;
    this.track = el.querySelector('.cs-carousel__track');
    this.slides = el.querySelectorAll('.cs-carousel__slide');
    this.dots = el.querySelectorAll('.cs-carousel__dot');
    this.prevBtn = el.querySelector('[data-carousel-prev]');
    this.nextBtn = el.querySelector('[data-carousel-next]');
    this.current = 0;
    this.total = this.slides.length;
    this.startX = 0;
    this.isDragging = false;

    this.bind();
  }

  bind() {
    this.prevBtn?.addEventListener('click', () => this.step(-1));
    this.nextBtn?.addEventListener('click', () => this.step(1));

    this.dots.forEach((dot, i) => {
      dot.addEventListener('click', () => this.goTo(i));
    });

    // Touch/swipe
    this.el.addEventListener('touchstart', (e) => {
      this.startX = e.touches[0].clientX;
    }, { passive: true });

    this.el.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - this.startX;
      if (Math.abs(dx) > 50) this.step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  step(dir) {
    this.goTo((this.current + dir + this.total) % this.total);
  }

  goTo(index) {
    this.current = index;
    this.track.style.transform = `translateX(-${100 * index}%)`;
    this.dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  }
}

/* ============================================
   TOC active highlight (case study)
   ============================================ */
function initToc() {
  const toc = document.querySelector('.cs-toc');
  if (!toc) return;

  const links = toc.querySelectorAll('a[href^="#"]');
  const sections = [...links].map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(a => a.classList.remove('active'));
        const link = toc.querySelector(`a[href="#${entry.target.id}"]`);
        link?.classList.add('active');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });

  sections.forEach(s => observer.observe(s));
}

/* ============================================
   Boot
   ============================================ */
/* ============================================
   Video block — see Renderer.video
   - Picks the one source this browser shows with transparency:
     Safari / every iOS browser → HEVC with alpha; Chrome, Firefox, Edge,
     Android → WebM VP9 with alpha; anything else (or a failed load) → the
     flattened MP4, and the container switches to the colour that MP4 was
     rendered on, so the fallback never shows a seam.
   - Loads nothing until the block is within ~1 screen of the viewport.
   - Autoplays muted and inline once well in view (if enabled), pauses when
     it leaves, never resumes after the reader paused it, and never
     autoplays under prefers-reduced-motion.
   ============================================ */
const VIDEO_ICONS = {
  play:  `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 1.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L4.4 1.3a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>`,
  pause: `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="2.8" height="10" rx=".8" fill="currentColor"/><rect x="8.2" y="2" width="2.8" height="10" rx=".8" fill="currentColor"/></svg>`,
  playLarge: `<svg width="22" height="22" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 1.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L4.4 1.3a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>`,
  fullscreen: `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 5V1.5H5M9 1.5h3.5V5M12.5 9v3.5H9M5 12.5H1.5V9"/></svg>`,
  exitFullscreen: `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 1.5V5H1.5M12.5 5H9V1.5M9 12.5V9h3.5M1.5 9H5v3.5"/></svg>`,
};

// Which source to use, in order of preference, for this browser.
// Exposed for the editor, which shows the same choice in its preview.
function videoCandidates(sources, video) {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
  const webkitOnly = iOS || safari;            // VP9 plays here, but without alpha
  const list = [];
  if (webkitOnly && sources.hevc && video.canPlayType('video/mp4; codecs="hvc1"'))
    list.push({ src: sources.hevc, kind: 'hevc' });
  if (!webkitOnly && sources.webm && video.canPlayType('video/webm; codecs="vp09.00.10.08"'))
    list.push({ src: sources.webm, kind: 'webm' });
  if (sources.mp4) list.push({ src: sources.mp4, kind: 'mp4', fallback: true });
  // Last resort, so a block with a single file still plays somewhere
  if (!list.length) {
    if (sources.webm) list.push({ src: sources.webm, kind: 'webm' });
    if (sources.hevc) list.push({ src: sources.hevc, kind: 'hevc' });
  }
  return list;
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

class VideoBlock {
  constructor(root) {
    this.root   = root;
    this.stage  = root.querySelector('.cs-video__stage');
    this.video  = root.querySelector('video');
    if (!this.video || root.__videoBlock) return;
    root.__videoBlock = this;

    const d = this.video.dataset;
    this.sources  = { webm: d.srcWebm, hevc: d.srcHevc, mp4: d.srcMp4 };
    this.autoplay = d.autoplay !== 'false';
    this.candidates = videoCandidates(this.sources, this.video);
    this.loaded = false;
    this.inView = false;
    this.userPaused = false;     // reader pressed pause: stay paused
    this.toggles = root.querySelectorAll('[data-video-toggle]');
    this.fsBtn   = root.querySelector('[data-video-fullscreen]');

    this.video.muted = true;     // also as a property: required for autoplay
    this.video.defaultMuted = true;
    root.classList.add('is-paused');
    this.bind();
    this.renderButtons();
    this.observe();
  }

  bind() {
    const v = this.video;
    this.toggles.forEach(b => b.addEventListener('click', () => this.toggle()));
    v.addEventListener('click', () => this.toggle());
    v.addEventListener('play',  () => this.renderButtons());
    v.addEventListener('pause', () => this.renderButtons());
    v.addEventListener('ended', () => this.renderButtons());
    v.addEventListener('error', () => this.next());

    if (this.fsBtn) {
      const canFs = this.stage.requestFullscreen || this.stage.webkitRequestFullscreen || v.webkitEnterFullscreen;
      if (!canFs) this.fsBtn.remove();
      else this.fsBtn.addEventListener('click', () => this.fullscreen());
      document.addEventListener('fullscreenchange', () => this.renderButtons());
      document.addEventListener('webkitfullscreenchange', () => this.renderButtons());
    }

    reducedMotion.addEventListener?.('change', () => {
      if (reducedMotion.matches && !this.video.paused && !this.userStarted) this.video.pause();
    });
  }

  // Lazy load + visibility-driven autoplay
  observe() {
    if (!('IntersectionObserver' in window)) { this.load(); return; }
    this.nearObs = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { this.load(); this.nearObs.disconnect(); }
    }, { rootMargin: '100% 0px' });
    this.nearObs.observe(this.root);

    // "Well in view": 60% of the frame, or of the screen for a frame taller than it
    this.viewObs = new IntersectionObserver(entries => {
      const e = entries[entries.length - 1];
      const box = e.boundingClientRect.height || 1;
      const visible = e.intersectionRect.height / Math.min(box, window.innerHeight);
      if (visible >= 0.6 && !this.inView) { this.inView = true; this.onEnter(); }
      else if (visible < 0.25 && this.inView) { this.inView = false; this.onLeave(); }
    }, { threshold: [0, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    this.viewObs.observe(this.stage);
  }

  load() {
    if (this.loaded) return;
    this.loaded = true;
    this.next();
  }

  // Use the next candidate source (first call: the preferred one)
  next() {
    const c = this.candidates.shift();
    if (!c) { this.root.classList.add('is-error'); return; }
    this.current = c;
    this.root.classList.toggle('cs-video--fallback', !!c.fallback);
    this.root.dataset.videoKind = c.kind;
    this.video.preload = 'auto';
    this.video.src = c.src;
    this.video.load();
    if (this.inView) this.onEnter();
  }

  onEnter() {
    if (this.userPaused) return;
    if ((this.autoplay && !reducedMotion.matches) || this.userStarted) this.play();
  }

  onLeave() {
    if (!this.video.paused) { this.video.pause(); }
  }

  play() {
    this.load();
    const p = this.video.play();
    if (p && p.catch) p.catch(() => this.renderButtons()); // autoplay refused: stay on poster + play button
  }

  toggle() {
    if (this.video.paused || this.video.ended) {
      this.userPaused = false;
      this.userStarted = true;
      this.play();
    } else {
      this.userPaused = true;
      this.video.pause();
    }
  }

  fullscreen() {
    const doc = document;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      return;
    }
    if (this.stage.requestFullscreen) this.stage.requestFullscreen();
    else if (this.stage.webkitRequestFullscreen) this.stage.webkitRequestFullscreen();
    else if (this.video.webkitEnterFullscreen) { this.play(); this.video.webkitEnterFullscreen(); } // iPhone
  }

  renderButtons() {
    const playing = !this.video.paused && !this.video.ended;
    this.root.classList.toggle('is-paused', !playing);
    this.toggles.forEach(b => {
      if (b.classList.contains('cs-video__play')) { b.innerHTML = VIDEO_ICONS.playLarge; return; }
      b.innerHTML = playing ? VIDEO_ICONS.pause : VIDEO_ICONS.play;
      b.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    });
    if (this.fsBtn) {
      const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      this.fsBtn.innerHTML = fs ? VIDEO_ICONS.exitFullscreen : VIDEO_ICONS.fullscreen;
      this.fsBtn.setAttribute('aria-label', fs ? 'Exit fullscreen' : 'View video fullscreen');
    }
  }
}

function initVideos(scope) {
  (scope || document).querySelectorAll('[data-video-block]').forEach(el => new VideoBlock(el));
}

document.addEventListener('DOMContentLoaded', () => {
  window.__lightbox = new Lightbox();
  initProjectCards();
  document.querySelectorAll('.cs-carousel').forEach(el => new Carousel(el));
  initToc();
  initContactDrawer();
});

/* ── Contact drawer (case study nav only) ── */
function initContactDrawer() {
  const btn    = document.getElementById('contact-btn');
  const drawer = document.getElementById('contact-drawer');
  if (!btn || !drawer) return;

  function open() {
    btn.setAttribute('aria-expanded', 'true');
    drawer.hidden = false;
  }

  function close() {
    btn.setAttribute('aria-expanded', 'false');
    drawer.hidden = true;
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    btn.getAttribute('aria-expanded') === 'true' ? close() : open();
  });

  document.addEventListener('click', (e) => {
    if (!drawer.hidden && !btn.contains(e.target) && !drawer.contains(e.target)) close();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) { close(); btn.focus(); }
  });
}

/* Expose for re-init after dynamic content injection */
window._Lightbox  = Lightbox;
window._Carousel  = Carousel;
window._initToc   = initToc;
window._initVideos = initVideos;
window._VideoBlock = VideoBlock;
window._videoCandidates = videoCandidates;
