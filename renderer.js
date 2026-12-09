/* renderer.js — Pure rendering functions. Return HTML strings; no DOM side-effects. */

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* SVG icons for sidebar contact items */
const CONTACT_ICONS = {
  location: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  email:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/></svg>`,
  linkedin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-5M12 11a3 3 0 0 1 6 0v5"/></svg>`,
};

const Renderer = {

  /* ── Homepage ──────────────────────────────────────────────────────────── */

  /* Optional hoverSrc is stacked on top and crossfaded in on hover (see .avatar__img--hover). */
  avatar(src, hoverSrc) {
    return (src ? `<img class="avatar__img" src="${esc(src)}" alt="">` : '')
      + (hoverSrc ? `<img class="avatar__img avatar__img--hover" src="${esc(hoverSrc)}" alt="" aria-hidden="true">` : '');
  },

  tags(tags) {
    return tags.map(t => `<span class="tag">${esc(t)}</span>`).join('');
  },

  contact(items) {
    return items.map(item => {
      if (item.type === 'location') {
        return `<span class="contact-item">${CONTACT_ICONS.location}${esc(item.text)}</span>`;
      }
      if (item.type === 'email') {
        return `<a href="mailto:${esc(item.value)}" class="contact-item">${CONTACT_ICONS.email}${esc(item.value)}</a>`;
      }
      if (item.type === 'linkedin') {
        return `<a href="https://linkedin.com/in/${esc(item.handle)}" target="_blank" rel="noopener" class="contact-item">${CONTACT_ICONS.linkedin}LinkedIn</a>`;
      }
      return '';
    }).join('');
  },

  /* ── Career & education (About tab) ──────────────────────────────────────
     From about.career in portfolio.json. A heading above two columns:
     education on the left; one continuous list of career entries on the
     right, ordered by Renderer.careerOrder. Entries marked
     `current` get the configurable tinted highlight; its colour comes from the
     data as CSS variables, never hard-coded. Descriptions may contain the
     editor's inline <strong>/<em> (same as other editor HTML fields). */
  career(c) {
    if (!c || c.visible === false) return '';
    const hex = v => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '') ? v : null);
    const cur = c.current || {};
    const curVars = hex(cur.background) ? `--career-current-bg: ${cur.background}` : '';

    const education = (c.education || []).filter(e => e.visible !== false && (e.title || e.subtext));
    const eduHtml = education.length ? `<div class="career__education">
  <ul class="career-edu">${education.map(e => `
    <li class="career-edu__item">
      <p class="career-edu__title">${esc(e.title || '')}</p>
      ${e.subtext ? `<p class="career-edu__sub">${esc(e.subtext)}</p>` : ''}
    </li>`).join('')}
  </ul>
</div>` : '';

    const entry = e => {
      const isCurrent = !!e.current;
      const cls = 'career-entry' + (isCurrent && cur.highlight !== false ? ' career-entry--current' : '');
      return `<li class="${cls}"><div class="career-entry__body">
  ${e.role ? `<p class="career-entry__role">${esc(e.role)}</p>` : ''}
  ${e.company ? `<p class="career-entry__company">${esc(e.company)}</p>` : ''}
  ${e.dates ? `<p class="career-entry__dates">${esc(e.dates)}</p>` : ''}
  ${e.description ? `<p class="career-entry__desc">${e.description}</p>` : ''}
</div></li>`;
    };

    const entries = Renderer.careerOrder(
      (c.entries || []).filter(e => e.visible !== false && (e.company || e.role)), c.order);

    // Section heading sits above both columns
    return `${c.heading ? `<h3 class="career__heading" id="career-heading">${esc(c.heading)}</h3>` : ''}
<div class="career"${curVars ? ` style="${curVars}"` : ''}>
  <div class="career__intro">
    ${eduHtml}
  </div>
  <div class="career__entries"><ul class="career-list">${entries.map(entry).join('')}</ul></div>
</div>`;
  },

  /* Career entry order, shared by the site and the editor.
     'manual' → as listed. Otherwise (default) current position(s) first, then
     newest start date first — read from the start of the free-text Dates
     field ("Jan 2022 – Present", "2021", …); entries without a readable date
     go last. Ties keep their listed order. */
  careerOrder(entries, order) {
    if (order === 'manual') return entries.slice();
    const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const start = e => {
      const d = e.dates || '';
      const m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{4})/i.exec(d);
      if (m) return +m[2] * 12 + MONTHS.indexOf(m[1].toLowerCase());
      const y = /\b(\d{4})\b/.exec(d);
      return y ? +y[1] * 12 : -1;
    };
    return entries
      .map((e, i) => ({ e, i, s: start(e) }))
      .sort((a, b) => (!!b.e.current - !!a.e.current) || (b.s - a.s) || (a.i - b.i))
      .map(x => x.e);
  },

  /* ── Recommendations (About tab) ─────────────────────────────────────────
     From about.recommendations in portfolio.json. Hidden section/items render
     nothing. Text is shown in full, escaped, with its line breaks kept (CSS pre-line). The
     avatar sits over an initials fallback, shown if there's no image or it
     fails to load (index.html removes broken <img>s). */
  recommendations(rec) {
    if (!rec || rec.visible === false) return '';
    const items = (rec.items || []).filter(r => r.visible !== false && (r.name || r.text));
    if (!items.length) return '';
    const initials = name => (name || '').trim().split(/\s+/).filter(Boolean)
      .map(w => w[0]).filter((c, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();

    const cards = items.map(r => `<li class="rec-card">
  <div class="rec-card__header">
    <span class="rec-avatar" aria-hidden="true">${esc(initials(r.name))}${r.avatar
      ? `<img class="rec-avatar__img" src="${esc(r.avatar)}" alt="" loading="lazy">` : ''}</span>
    <div class="rec-card__who">
      <p class="rec-card__name">${esc(r.name || '')}</p>
      ${r.title ? `<p class="rec-card__title">${esc(r.title)}</p>` : ''}
      ${r.relationship ? `<p class="rec-card__relationship">${esc(r.relationship)}</p>` : ''}
    </div>
  </div>
  <p class="rec-card__text">${esc((r.text || '').trim())}</p>
</li>`).join('\n');

    return `<h3 class="recs__heading" id="recs-heading">${esc(rec.heading || 'Recommendations')}</h3>
${rec.subtitle ? `<p class="recs__subtitle">${esc(rec.subtitle)}</p>` : ''}
<ul class="recs__grid">
${cards}
</ul>`;
  },

  /* ── The story so far (About tab) ────────────────────────────────────────
     From about.story in portfolio.json: a row of illustrated panels (a
     swipeable strip on narrow screens). Hidden section/panels render nothing.
     A panel without an illustration keeps its 5:4 neutral placeholder box;
     index.html removes broken <img>s so the placeholder shows instead. */
  story(s) {
    if (!s || s.visible === false) return '';
    const items = (s.items || []).filter(p => p.visible !== false && (p.heading || p.label || p.description || p.image));
    if (!items.length) return '';

    const panels = items.map(p => {
      const kicker = [p.number, p.label].filter(Boolean).map(esc);
      return `<li class="story-panel">
  <div class="story-panel__media">${p.image
    ? `<img class="story-panel__img" src="${esc(p.image)}" alt="" loading="lazy">` : ''}</div>
  <div class="story-panel__body">
    ${kicker.length ? `<p class="story-panel__label">${p.number ? `<span class="story-panel__num">${kicker.shift()}</span>` : ''}${kicker.length ? `<span>${kicker[0]}</span>` : ''}</p>` : ''}
    ${p.heading ? `<h4 class="story-panel__heading">${esc(p.heading)}</h4>` : ''}
    ${p.description ? `<p class="story-panel__desc">${esc(p.description)}</p>` : ''}
  </div>
</li>`;
    }).join('\n');

    return `<h3 class="story__heading" id="story-heading">${esc(s.heading || 'The story so far')}</h3>
<ul class="story__track" tabindex="0" aria-label="${esc(s.heading || 'The story so far')}">
${panels}
</ul>`;
  },

  projectCard(p) {
    const draftBadge = p.status === 'draft'
      ? `<span class="project-card__draft-badge">Draft</span>`
      : '';
    const imgInner = p.image
      ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">`
      : '';
    const hoverStyle = p.hoverColor ? ` style="--hover-bg: ${esc(p.hoverColor)};"` : '';
    return `<a class="project-card" href="${esc(p.url)}"${hoverStyle}>
  ${draftBadge}
  <div class="project-card__image">${imgInner}</div>
  <div class="project-card__hover-bg" aria-hidden="true"></div>
  <div class="project-card__body">
    <p class="project-card__title">${esc(p.title)}</p>
    <p class="project-card__subtitle">${esc(p.subtitle)}</p>
    <span class="project-card__link">Read Case Study &nbsp;&#8594;</span>
  </div>
</a>`;
  },

  /* meta = { date, readMins }, both optional — either can be left out
     (e.g. a fetch failure or a missing publishedAt) and the row degrades
     gracefully: an empty meta renders no row at all, never "undefined",
     "NaN", or a lone "·". */
  article(pub, meta) {
    const metaParts = [];
    if (meta?.date) metaParts.push(esc(meta.date));
    if (meta?.readMins) metaParts.push(`${esc(meta.readMins)} min read`);
    const metaRow = metaParts.length
      ? `<p class="article__meta">${metaParts.join(' &middot; ')}</p>`
      : '';

    return `<a class="article" href="${esc(pub.url)}">
  <div class="article__image">
    <div class="article__image-bg">${pub.image ? `<img src="${esc(pub.image)}" alt="${esc(pub.title)}" loading="lazy">` : ''}</div>
  </div>
  <div class="article__body">
    <p class="article__title">${esc(pub.title)}</p>
    ${metaRow}
    <p class="article__excerpt">${esc(pub.excerpt)}</p>
    <span class="article__link">Read article <span>&#8594;</span></span>
  </div>
</a>`;
  },

  /* ── Case study ──────────────────────────────────────────────────────────── */

  metaItems(items) {
    return items.map(item => `<div class="cs-meta-item">
  <span class="label">${esc(item.label)}</span>
  <p${item.accent ? ' class="accent"' : ''}>${esc(item.value)}</p>
</div>`).join('');
  },

  tocList(toc) {
    return toc.map(item => `<li><a href="#${esc(item.id)}">${esc(item.label)}</a></li>`).join('');
  },

  carousel(data) {
    const slides = data.slides.map(s => `<div class="cs-carousel__slide">
  <img src="${esc(s.src)}" alt="${esc(s.alt)}" loading="lazy">
</div>`).join('');

    const dots = data.slides.map((_, i) =>
      `<button class="cs-carousel__dot${i === 0 ? ' active' : ''}" aria-label="Slide ${i + 1}"></button>`
    ).join('');

    const sizeClass = data.size ? ` cs-carousel--${esc(data.size)}` : '';

    return `<div class="cs-carousel${sizeClass}" aria-label="${esc(data.label || '')}">
  <div class="cs-carousel__track-wrap">
    <div class="cs-carousel__track">
      ${slides}
    </div>
  </div>
  <div class="cs-carousel__controls">
    <div class="cs-carousel__dots">${dots}</div>
    <div class="cs-carousel__arrows">
      <button class="cs-carousel__btn" data-carousel-prev aria-label="Previous">&#8592;</button>
      <button class="cs-carousel__btn" data-carousel-next aria-label="Next">&#8594;</button>
    </div>
  </div>
</div>`;
  },

  metricsGrid(metrics) {
    const cards = metrics.map(m => `<div class="result-card">
  <div class="result-card__number">${esc(m.number)}</div>
  <p class="result-card__label">${esc(m.label)}</p>
</div>`).join('');
    return `<div class="results-grid">${cards}</div>`;
  },

  infoListCard(data) {
    const items = data.items.map(item => `<li>${esc(item)}</li>`).join('');
    return `<div class="cs-info-list-card">
  <h3 class="cs-info-list-card__title">${esc(data.title)}</h3>
  <ul>${items}</ul>
</div>`;
  },

  keyInsightsTable(data) {
    const titleHtml = data.title
      ? `<h3 class="cs-key-insights__title">${esc(data.title)}</h3>`
      : '';
    const rows = (data.items || []).map(item => `<div class="cs-key-insights__row">
  <p class="cs-key-insights__finding">${esc(item.finding)}</p>
  <span class="cs-key-insights__arrow" aria-hidden="true">&#8594;</span>
  <p class="cs-key-insights__insight">${esc(item.insight)}</p>
</div>`).join('');
    return `<div class="cs-key-insights">
  ${titleHtml}
  <div class="cs-key-insights__table" role="list" aria-label="${esc(data.title || 'Key insights')}">
    <div class="cs-key-insights__header">
      <span class="cs-key-insights__header-cell">Insight</span>
      <span class="cs-key-insights__header-cell" aria-hidden="true"></span>
      <span class="cs-key-insights__header-cell">Design decision</span>
    </div>
    ${rows}
  </div>
</div>`;
  },

  personasGrid(personas) {
    const rows = personas.map(p => {
      const avatarInner = p.image
        ? `<img src="${esc(p.image)}" alt="${esc(p.role)}" loading="lazy">`
        : '';
      const quoteHtml = (p.quote || '').trim()
        ? `<p class="cs-personas-table__quote">&ldquo;${esc(p.quote)}&rdquo;</p>`
        : '';
      return `<div class="cs-personas-table__row">
  <div class="cs-personas-table__cell cs-personas-table__cell--user">
    <div class="cs-personas-table__avatar" aria-hidden="true">${avatarInner}</div>
    <h4 class="cs-personas-table__name">${esc(p.role)}</h4>
    ${quoteHtml}
  </div>
  <div class="cs-personas-table__cell cs-personas-table__cell--goal">
    <span class="cs-personas-table__mobile-label">Goal</span>
    <p class="cs-personas-table__goal">${esc(p.goal)}</p>
  </div>
  <div class="cs-personas-table__cell cs-personas-table__cell--challenge">
    <span class="cs-personas-table__mobile-label">Challenge</span>
    <p class="cs-personas-table__challenge">${esc(p.challenge)}</p>
  </div>
</div>`;
    }).join('');
    return `<div class="cs-personas-table">
  <div class="cs-personas-table__header">
    <span class="cs-personas-table__header-cell">User</span>
    <span class="cs-personas-table__header-cell">Goal</span>
    <span class="cs-personas-table__header-cell">Challenge</span>
  </div>
  ${rows}
</div>`;
  },

  /* ── Video block ─────────────────────────────────────────────────────────
     A product walkthrough on an editable container. The video file carries
     no background of its own (alpha WebM / HEVC), so the colour, padding,
     scale and corner radius below restyle it without rendering it again.
     Every appearance value becomes a CSS variable on the figure, so the
     editor's live preview can change them in place.
     main.js (VideoBlock) picks the source the browser can show with alpha,
     loads it only near the viewport, and runs autoplay / controls. */
  VIDEO_DEFAULTS: {
    appearance: { background: '#F2F0EC', transparent: false, paddingX: 48, paddingY: 48, scale: 100, radius: 16, size: 'standard', fitScreen: true },
    playback:   { autoplay: true, loop: true, controls: true, fullscreen: true },
  },

  // Normalised settings: defaults filled in, numbers clamped, colours checked.
  videoSettings(b) {
    const D = Renderer.VIDEO_DEFAULTS;
    const a = Object.assign({}, D.appearance, b.appearance || {});
    const p = Object.assign({}, D.playback, b.playback || {});
    const hex = v => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '') ? v : null);
    const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
    return {
      background: hex(a.background) || D.appearance.background,
      transparent: !!a.transparent,
      paddingX: num(a.paddingX, 0, 200, D.appearance.paddingX),
      paddingY: num(a.paddingY, 0, 200, D.appearance.paddingY),
      scale:    num(a.scale, 50, 150, 100),
      radius:   num(a.radius, 0, 64, D.appearance.radius),
      size:     ['standard', 'big'].includes(a.size) ? a.size : 'standard',
      fitScreen: a.fitScreen !== false,
      fallbackBackground: hex(b.fallbackBackground) || hex(a.background) || D.appearance.background,
      autoplay: p.autoplay !== false,
      loop: p.loop !== false,
      controls: p.controls !== false,
      fullscreen: p.fullscreen !== false,
      ratio: (+b.width > 0 && +b.height > 0) ? `${+b.width} / ${+b.height}` : '16 / 9',
    };
  },

  // CSS variables for the container; shared with the editor's live preview.
  videoStyle(s) {
    return [
      `--video-bg: ${s.transparent ? 'transparent' : s.background}`,
      `--video-fallback-bg: ${s.fallbackBackground}`,
      `--video-px: ${s.paddingX}px`,
      `--video-py: ${s.paddingY}px`,
      `--video-scale: ${s.scale / 100}`,
      `--video-radius: ${s.radius}px`,
      `--video-ratio: ${s.ratio}`,
    ].join('; ');
  },

  videoClass(s) {
    return 'cs-video'
      + (s.size === 'big' ? ' cs-video--big' : '')
      + (s.transparent ? ' cs-video--transparent' : '')
      + (s.fitScreen ? ' cs-video--fit' : '');
  },

  video(b) {
    const src = b.sources || {};
    if (!src.webm && !src.hevc && !src.mp4) return '';
    const s = Renderer.videoSettings(b);
    const label = b.label || b.heading || 'Product walkthrough video';
    const data = [
      src.webm ? ` data-src-webm="${esc(src.webm)}"` : '',
      src.hevc ? ` data-src-hevc="${esc(src.hevc)}"` : '',
      src.mp4  ? ` data-src-mp4="${esc(src.mp4)}"`   : '',
      ` data-autoplay="${s.autoplay}" data-loop="${s.loop}"`,
    ].join('');
    const controls = s.controls ? `<div class="cs-video__controls">
      <button type="button" class="cs-video__btn" data-video-toggle aria-label="Play video"></button>
      ${s.fullscreen ? `<button type="button" class="cs-video__btn" data-video-fullscreen aria-label="View video fullscreen"></button>` : ''}
    </div>
    <button type="button" class="cs-video__play" data-video-toggle aria-hidden="true" tabindex="-1"></button>` : '';
    return `<figure class="${Renderer.videoClass(s)}" style="${Renderer.videoStyle(s)}" data-video-block>
  ${b.heading ? `<h3 class="cs-video__heading">${esc(b.heading)}</h3>` : ''}
  ${b.description ? `<p class="cs-video__desc">${esc(b.description)}</p>` : ''}
  <div class="cs-video__stage">
    <div class="cs-video__frame">
      <video class="cs-video__media" muted playsinline webkit-playsinline disablepictureinpicture preload="none"${s.loop ? ' loop' : ''}${b.poster ? ` poster="${esc(b.poster)}"` : ''} aria-label="${esc(label)}"${data}></video>
    </div>
    ${controls}
  </div>
</figure>`;
  },

  /* ── Video references ────────────────────────────────────────────────────
     A standalone body Video block (type 'video' with an id) owns the files,
     styling and playback settings. A nested 'videoRef' block in a section
     ({ type: 'videoRef', videoId }) shows that video at its own position;
     a referenced video is then not shown at its standalone position.
     Each video renders once (the first reference wins); a reference to a
     missing video renders nothing. Bodies without references are unchanged. */
  videoRefContext(items) {
    const byId = {};
    (items || []).forEach(it => { if (it && it.type === 'video' && it.id) byId[it.id] = it; });
    const referenced = new Set();
    (items || []).forEach(it => {
      if (it && it.type === 'section') (it.blocks || []).forEach(b => {
        if (b && b.type === 'videoRef' && byId[b.videoId]) referenced.add(b.videoId);
      });
    });
    return { byId, referenced, rendered: new Set() };
  },

  videoRef(b, ctx) {
    const v = ctx && ctx.byId[b.videoId];
    if (!v || ctx.rendered.has(b.videoId)) return '';
    ctx.rendered.add(b.videoId);
    return Renderer.video(v);
  },

  // Name shown for a video in the editor (Video card and Video Reference).
  videoName(v) {
    return (v && (v.name || v.heading)) || 'Untitled video';
  },

  block(b, ctx) {
    switch (b.type) {
      case 'paragraph':
        // "cs-paragraph" lets style.css preserve line breaks the author typed
        // in the editor textarea (white-space: pre-line) without affecting
        // callout/list text, which share the same raw-html rendering.
        return `<p class="cs-paragraph">${b.html}</p>`;

      case 'subheading':
        // b.text may contain inline <strong>/<em> from the editor's
        // formatting toolbar — same trust model as the paragraph/callout html fields.
        return `<h3>${b.text}</h3>`;

      case 'callout':
        return `<div class="cs-callout"><p>${b.html}</p></div>`;

      case 'list': {
        const tag = b.ordered ? 'ol' : 'ul';
        const items = b.items.map(item => `<li>${item.html}</li>`).join('');
        return `<${tag}>${items}</${tag}>`;
      }

      case 'image': {
        const modClass = b.size ? ` cs-hero-image--${esc(b.size)}` : '';
        const lbAttr = b.lightboxSrc
          ? ` data-lightbox-solo="${esc(b.lightboxSrc)}" data-lightbox-alt="${esc(b.alt || '')}" style="cursor: zoom-in;"`
          : '';
        return `<div class="cs-hero-image${modClass}"><img src="${esc(b.src)}" alt="${esc(b.alt || '')}" loading="lazy"${lbAttr}></div>`;
      }

      case 'carousel':
        return Renderer.carousel(b);

      case 'metrics':
        return Renderer.metricsGrid(b.items);

      case 'personas':
        return Renderer.personasGrid(b.items);

      case 'infoListCard':
        return Renderer.infoListCard(b);

      case 'keyInsightsTable':
        return Renderer.keyInsightsTable(b);

      case 'video':
        return Renderer.video(b);

      case 'videoRef':
        return Renderer.videoRef(b, ctx);

      default:
        return '';
    }
  },

  section(s, ctx) {
    const blocks = s.blocks.map(b => Renderer.block(b, ctx)).join('\n');
    return `<section id="${esc(s.id)}">
  <h2>${esc(s.heading)}</h2>
  ${blocks}
</section>`;
  },

  body(items) {
    const ctx = Renderer.videoRefContext(items);
    return (items || []).map(item => {
      if (item.type === 'section')  return Renderer.section(item, ctx);
      if (item.type === 'carousel') return Renderer.carousel(item);
      if (item.type === 'video')    return ctx.referenced.has(item.id) ? '' : Renderer.video(item);
      return '';
    }).join('\n');
  },

  /* Publish date — shared by the article page's byline and the Publications
     list, so both show the identical label for the same publishedAt value.
     Returns '' for a missing/invalid date so callers can drop it cleanly. */
  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00`);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  /* Reading time — shared by the article page's byline and the Publications
     list, so both compute the exact same value from the same body content.
     Word count is taken from the rendered body's plain text (what a reader
     actually sees, tags stripped), at 200wpm, rounded, minimum 1 minute. */
  readingTime(bodyItems) {
    const tmp = document.createElement('div');
    tmp.innerHTML = Renderer.body(bodyItems);
    const wordCount = (tmp.textContent.match(/\S+/g) || []).length;
    return Math.max(1, Math.round(wordCount / 200));
  },

  // label/linkText default to the case-study copy; article.html passes
  // 'Next article' / 'Read article' — same markup and design either way.
  nextProject(data, label = 'Next project', linkText = 'Read case study') {
    return `<div class="cs-next__text">
  <span class="label">${esc(label)}</span>
  <a href="${esc(data.url)}" class="cs-next__link">
    <h3>${data.titleHtml || esc(data.title || '')}</h3>
  </a>
  <a href="${esc(data.url)}" class="link-arrow" style="margin-top: var(--space-2); display: inline-flex">
    ${esc(linkText)} <span>&rarr;</span>
  </a>
</div>
<a href="${esc(data.url)}" class="cs-next__link">
  <div class="cs-next__image">
    <img src="${esc(data.image.src)}" alt="${esc(data.image.alt)}" loading="lazy">
  </div>
</a>`;
  },

};
