/* site.js – shared by every page: the sidebar and its menu, the contents list, folded sections, the result bar on phones, long tables,
   the key under a drawing, and the offline copy. */
(function () {
    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');
    var sidebarClose = document.getElementById('sidebarClose');
    var backdrop = document.getElementById('sidebarBackdrop');
    var main = document.getElementById('main');
    var topbar = document.querySelector('.topbar');
    var mobileQuery = window.matchMedia('(max-width: 991.98px)');

    /* ── Mobile sidebar (off-canvas below 992px) ── */
    function setSidebar(open, returnFocus) {
        if (!sidebar) { return; }
        sidebar.classList.toggle('open', open);
        document.body.classList.toggle('sidebar-open', open);
        if (sidebarToggle) { sidebarToggle.setAttribute('aria-expanded', open ? 'true' : 'false'); }
        if (backdrop) { backdrop.hidden = !open; }
        if (main) { main.inert = open; }
        if (open) {
            sidebar.focus();
        } else if (returnFocus && sidebarToggle) {
            sidebarToggle.focus();
        }
    }

    if (sidebar) {
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', function () { setSidebar(!sidebar.classList.contains('open')); });
        }
        if (sidebarClose) {
            sidebarClose.addEventListener('click', function () { setSidebar(false, true); });
        }
        if (backdrop) {
            backdrop.addEventListener('click', function () { setSidebar(false, true); });
        }
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && sidebar.classList.contains('open')) { setSidebar(false, true); }
        });
        /* "/" jumps to the search box in the menu, opening the panel first on small screens; not while typing in a box */
        document.addEventListener('keydown', function (e) {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) { return; }
            var el = e.target, tag = el && el.tagName, box = document.getElementById('menuSearch');
            if (!box || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) { return; }
            if (tag === 'INPUT' && !/^(radio|checkbox|button|submit|reset|range|color|file|image)$/.test(el.type)) { return; }
            e.preventDefault();
            if (mobileQuery.matches && !sidebar.classList.contains('open')) { setSidebar(true); }
            box.focus();
            box.select();
        });
        /* Tapping a link closes the panel on small screens */
        sidebar.addEventListener('click', function (e) {
            if (mobileQuery.matches && e.target.closest('.toc a, .chapter-menu a, .sidebar-title')) { setSidebar(false); }
        });
        /* Rotating or resizing up to desktop width resets the panel */
        var onBreakpoint = function (e) { if (!e.matches) { setSidebar(false); } };
        if (mobileQuery.addEventListener) {
            mobileQuery.addEventListener('change', onBreakpoint);
        } else if (mobileQuery.addListener) {
            mobileQuery.addListener(onBreakpoint);
        }
    }

    /* ── Sidebar menu toggles: each starts as its button's aria-expanded says, and a change is remembered ── */
    document.querySelectorAll('.chapter-toggle[aria-controls]').forEach(function (btn) {
        var list = document.getElementById(btn.getAttribute('aria-controls'));
        if (!list) { return; }
        var key = 'site.menu2.' + list.id;
        var setMenu = function (open) {
            list.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        var savedState = null;
        try { savedState = localStorage.getItem(key); } catch (e) { /* storage unavailable: use the default */ }
        setMenu(savedState ? savedState === 'open' : btn.getAttribute('aria-expanded') === 'true');
        btn.addEventListener('click', function () {
            var open = !list.classList.contains('open');
            setMenu(open);
            try { localStorage.setItem(key, open ? 'open' : 'closed'); } catch (e) { /* ignore */ }
        });
    });

    /* ── Scrollspy ── */
    var sections = document.querySelectorAll('main section[id]');
    var tocLinks = document.querySelectorAll('.sidebar .toc a');
    if (sections.length && tocLinks.length) {
        var ticking = false;

        /* A clicked entry stays highlighted until the reader scrolls the page themselves.
           This covers headings near the end that cannot be scrolled up to the top of the window. */
        var lockedTarget = null;
        var lockSettled = false;
        var settleTimer = null;

        var isTocTarget = function (id) {
            for (var i = 0; i < tocLinks.length; i++) {
                if (tocLinks[i].getAttribute('href') === '#' + id) { return true; }
            }
            return false;
        };
        var setActive = function (id) {
            tocLinks.forEach(function (link) {
                var match = link.getAttribute('href') === '#' + id;
                link.classList.toggle('active', match);
                if (match) { link.setAttribute('aria-current', 'location'); } else { link.removeAttribute('aria-current'); }
            });
        };
        /* Allow for the sticky mobile top bar; must exceed the CSS scroll-margin-top */
        var spyOffset = function () { return 40 + (topbar ? topbar.offsetHeight : 0); };
        var updateActive = function () {
            ticking = false;
            if (lockedTarget !== null) { setActive(lockedTarget); return; }
            var current = '';
            if ((window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 2)) {
                current = sections[sections.length - 1].id;
            } else {
                var offset = spyOffset();
                sections.forEach(function (s) { if (s.getBoundingClientRect().top <= offset) { current = s.id; } });
            }
            setActive(current || sections[0].id);
        };
        var requestUpdate = function () {
            if (!ticking) { ticking = true; window.requestAnimationFrame(updateActive); }
        };
        var settleAfter = function (ms) {
            clearTimeout(settleTimer);
            settleTimer = setTimeout(function () { lockSettled = true; }, ms);
        };
        var lockTo = function (id) {
            lockedTarget = id;
            lockSettled = false;
            settleAfter(300); /* if the page cannot move, there are no scroll events to wait for */
            setActive(id);
        };
        var releaseLock = function () {
            if (lockedTarget === null) { return; }
            lockedTarget = null;
            clearTimeout(settleTimer);
            requestUpdate();
        };

        tocLinks.forEach(function (link) {
            link.addEventListener('click', function () { lockTo(link.getAttribute('href').substring(1)); });
        });
        window.addEventListener('hashchange', function () {
            var id = decodeURIComponent(location.hash.substring(1));
            if (id && isTocTarget(id)) { lockTo(id); }
        });
        window.addEventListener('scroll', function () {
            if (lockedTarget !== null) {
                if (lockSettled) { releaseLock(); } else { settleAfter(150); }
                return;
            }
            requestUpdate();
        }, { passive: true });

        /* Wheel, touch-drag or keyboard scrolling of the page releases the highlight at once;
           scrolling inside the sidebar's own list does not */
        var onReaderScroll = function (e) {
            if (sidebar && sidebar.contains(e.target)) { return; }
            releaseLock();
        };
        window.addEventListener('wheel', onReaderScroll, { passive: true });
        window.addEventListener('touchmove', onReaderScroll, { passive: true });
        document.addEventListener('keydown', function (e) {
            if (/^(PageUp|PageDown|Home|End)$/.test(e.key) && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { releaseLock(); }
        });
        window.addEventListener('resize', requestUpdate);

        var initialId = decodeURIComponent(location.hash.substring(1));
        if (initialId && isTocTarget(initialId)) { lockTo(initialId); } else { updateActive(); }
    }
})();

/* ── Folded sections open when a link or the address points at them ── */
(function () {
    if (!document.querySelector('.sm-acc')) { return; }
    function openFor(id) {
        var el = id && document.getElementById(id), item = el && el.closest('.accordion-item');
        var body = item && item.querySelector('.accordion-collapse'), btn = item && item.querySelector('.accordion-button');
        if (!body || body.classList.contains('show')) { return null; }
        body.classList.add('show');                                  /* at once, so the page lands in the right place */
        item.classList.add('is-open');
        if (btn) { btn.classList.remove('collapsed'); btn.setAttribute('aria-expanded', 'true'); }
        return el;
    }
    /* is-open marks the sections the reader has open, the only ones printed */
    document.addEventListener('show.bs.collapse', function (e) { var it = e.target.closest('.sm-acc .accordion-item'); if (it) { it.classList.add('is-open'); } });
    document.addEventListener('hide.bs.collapse', function (e) { var it = e.target.closest('.sm-acc .accordion-item'); if (it) { it.classList.remove('is-open'); } });
    function fromHash(h) { try { return decodeURIComponent((h || '').replace(/^#/, '')); } catch (e) { return ''; } }
    document.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (a) { openFor(fromHash(a.getAttribute('href'))); }
    }, true);
    window.addEventListener('hashchange', function () { openFor(fromHash(location.hash)); });
    var first = openFor(fromHash(location.hash));                     /* opened after the browser went to the address, so go there again */
    if (first) { window.addEventListener('load', function () { setTimeout(function () { first.scrollIntoView({ block: 'start' }); }, 0); }); }
})();

/* ── Result bar on phones and tablets: a one-line summary of the page's main result while it is off screen ── */
(function () {
    var bar = document.getElementById('calcBar');
    if (!bar || !bar.classList.contains('calc-bar-auto')) { return; }
    var link = bar.querySelector('a'), target = document.getElementById((link.getAttribute('href') || '').slice(1));
    var sel = bar.getAttribute('data-source'), srcs = sel ? sel.split('+').map(function (x) { return document.querySelector(x); }).filter(Boolean) : [], src = srcs[0] || (target && (target.querySelector('.sm-facts') || target.querySelector('.dc-answer') || target.querySelector('[aria-live]')));
    var place = document.getElementById('barPlace'), value = document.getElementById('barValue'), from = document.getElementById('placeName');
    if (!target || !src || !place || !value) { bar.parentNode.removeChild(bar); return; }
    value.removeAttribute('role');                                   /* the summary changes often, so it is not announced */
    function clean(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
    function cellText(c) {                                         /* a table cell without its small print */
        var k = c.cloneNode(true);
        Array.prototype.forEach.call(k.querySelectorAll('.sm-sub, small, .small, .text-body-secondary'), function (x) { x.parentNode.removeChild(x); });
        return clean(k.textContent);
    }
    function summary() {
        if (srcs.length > 1) { return srcs.map(function (x) { return clean(x.innerText); }).filter(Boolean).join(' \u00b7 '); }
        if (src.classList.contains('dc-answer')) { return clean((src.firstElementChild || src).textContent); }
        if (src.classList.contains('sm-facts')) {                    /* the first two facts: label and value */
            return Array.prototype.slice.call(src.children, 0, 2).map(function (d) {
                var dt = d.querySelector('dt'), dd = d.querySelector('dd'), small = dd && dd.querySelector('small'), v = dd ? clean(dd.textContent.replace(small ? small.textContent : '', '')) : '';
                return v ? clean(dt ? dt.textContent : '') + ' ' + v : '';
            }).filter(Boolean).join(' \u00b7 ');
        }
        if (src.tagName === 'TABLE') { return Array.prototype.slice.call(src.querySelectorAll('tbody tr'), 0, 2).map(function (r) { return Array.prototype.slice.call(r.cells, 0, 2).map(cellText).join(' '); }).join(' \u00b7 '); }
        if (src.id === 'boardGrid') {
            return Array.prototype.slice.call(src.querySelectorAll('.wc-card'), 0, 4).map(function (c) {
                var n = c.querySelector('.wc-name'), t = c.querySelector('.wc-hm'), a = c.querySelector('.wc-ampm');
                return clean((n ? n.textContent : '') + ' ' + (t ? t.textContent : '') + (a ? ' ' + a.textContent : ''));
            }).join(' \u00b7 ');
        }
        return clean(src.innerText);
    }
    var last = 0, timer = 0, badge = document.getElementById('status');
    if (badge && !badge.classList.contains('badge')) { badge = null; }
    function update() {
        timer = 0; last = Date.now();
        var t = summary(), st = badge && !badge.hidden && /text-bg-(danger|warning)/.test(badge.className) ? clean(badge.textContent) : '';
        if (st) { t = st + (t ? ' \u00b7 ' + t : ''); }                /* a failed or qualified result says so first */
        value.textContent = t.length > 140 ? t.slice(0, 137) + '\u2026' : t;
        place.textContent = from ? clean(from.textContent) : '';
    }
    function soon() { if (!timer) { timer = setTimeout(update, Math.max(0, 250 - (Date.now() - last))); } }
    if (window.MutationObserver) {
        (srcs.length ? srcs : [src]).forEach(function (x) { new MutationObserver(soon).observe(x, { childList: true, subtree: true, characterData: true }); });
        if (from) { new MutationObserver(soon).observe(from, { childList: true, subtree: true, characterData: true }); }
        if (badge) { new MutationObserver(soon).observe(badge, { childList: true, subtree: true, characterData: true, attributes: true }); }
    }
    update();
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) { entries.forEach(function (e) { bar.hidden = e.isIntersecting || !value.textContent; }); }, { rootMargin: '0px 0px -10% 0px' }).observe(target);
    }
})();

/* ── Long tables on phones: the first rows, with a button to show the rest ── */
(function () {
    var LIMIT = 6, MIN = 9;
    function rowsOf(t) { var out = []; Array.prototype.forEach.call(t.tBodies, function (b) { out = out.concat(Array.prototype.slice.call(b.rows)); }); return out; }
    function apply(t) {
        var rows = rowsOf(t), btn = t.smMoreBtn;
        if (rows.length < MIN) {
            t.classList.remove('sm-collapsed');
            rows.forEach(function (r) { r.classList.remove('sm-more'); });
            if (btn) { btn.hidden = true; }
            return;
        }
        rows.forEach(function (r, i) { r.classList.toggle('sm-more', i >= LIMIT); });
        if (!btn) {
            btn = t.smMoreBtn = document.createElement('button');
            btn.type = 'button'; btn.className = 'btn btn-outline-secondary mt-2 sm-more-btn d-print-none';
            var wrap = t.closest('.table-responsive') || t;
            wrap.parentNode.insertBefore(btn, wrap.nextSibling);
            btn.addEventListener('click', function () { t.smOpen = !t.smOpen; apply(t); if (!t.smOpen) { (t.closest('section') || t).scrollIntoView({ block: 'start' }); } });
        }
        btn.hidden = false;
        t.classList.toggle('sm-collapsed', !t.smOpen);
        btn.textContent = t.smOpen ? 'Show fewer rows' : 'Show all ' + rows.length + ' rows';
        btn.setAttribute('aria-expanded', t.smOpen ? 'true' : 'false');
    }
    function start() {
        Array.prototype.forEach.call(document.querySelectorAll('main table.sm-table, main table.dc-table'), function (t) {
            if (t.hasAttribute('data-all')) { return; }
            apply(t);
            if (window.MutationObserver) { new MutationObserver(function () { apply(t); }).observe(t, { childList: true }); }
        });
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* ── Keys on date and time pages: left and right arrows change the day, T goes to today, N goes to now. No hint is shown ── */
(function () {
    var prev = document.getElementById('prevDay'), next = document.getElementById('nextDay'), today = document.getElementById('todayBtn'), now = document.getElementById('nowBtn');
    if (!prev && !next && !today && !now) { return; }
    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) { return; }
        var el = e.target, tag = el && el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable) || document.body.classList.contains('sidebar-open')) { return; }
        var b = e.key === 'ArrowLeft' ? prev : e.key === 'ArrowRight' ? next : (e.key === 't' || e.key === 'T') ? today : (e.key === 'n' || e.key === 'N') ? now : null;
        if (b && !b.disabled && b.offsetParent !== null) { e.preventDefault(); b.click(); }
    });
})();

/* ── Ready mark: set once the page has loaded and drawn twice, so automated checks know when to look ── */
(function () {
    var done = false;
    function mark() { if (!done) { done = true; document.documentElement.setAttribute('data-ready', '1'); } }
    function after() { requestAnimationFrame(function () { requestAnimationFrame(mark); }); setTimeout(mark, 250); }
    if (document.readyState === 'complete') { after(); } else { window.addEventListener('load', after); }
})();
/* The offline copy: on the published site only, not in previews or files opened from disk */
(function () {
    'use strict';
    try { if (!('serviceWorker' in navigator) || window.SKY_SANDBOX || !/^https?:$/.test(location.protocol) || window.self !== window.top) { return; } } catch (e) { return; }
    window.addEventListener('load', function () { try { navigator.serviceWorker.register('sw.js').catch(function () { /* not available here */ }); } catch (e) { /* not allowed here */ } });
})();

/* ── A table or panel that scrolls sideways can take keyboard focus, so it can be scrolled without a mouse ── */
(function () {
    var timer;
    function mark() {
        Array.prototype.forEach.call(document.querySelectorAll('main .table-responsive'), function (w) {
            var over = w.scrollWidth > w.clientWidth + 1;
            if (over && !w.hasAttribute('tabindex')) {
                w.setAttribute('tabindex', '0'); w.smScroll = true;
                if (!w.hasAttribute('aria-label')) { var s = w.closest('section'), h = s && s.querySelector('h2'); w.setAttribute('role', 'region'); w.setAttribute('aria-label', (h ? h.textContent : 'Table') + ', scrolls sideways'); }
            } else if (!over && w.smScroll) { w.removeAttribute('tabindex'); w.smScroll = false; }
        });
    }
    function soon() { if (!timer) { timer = setTimeout(function () { timer = 0; mark(); }, 300); } }   /* at most about three times a second, even while a page keeps redrawing */
    function start() {
        soon();
        window.addEventListener('resize', soon);
        var main = document.querySelector('main');
        if (main && window.MutationObserver) { new MutationObserver(soon).observe(main, { childList: true, subtree: true }); }
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* ── Phones: buttons that share a row are the same width, two to a line. If any label is too long for half the line,
   every button in that row takes a full line, so they still match ── */
(function () {
    var mq = window.matchMedia ? window.matchMedia('(max-width: 575.98px)') : null, SEL = 'main .d-flex.flex-wrap, main .d-flex.justify-content-end', queued = false;
    function fit() {
        queued = false;
        Array.prototype.forEach.call(document.querySelectorAll(SEL), function (row) {
            row.classList.remove('sm-btn-full');
            if (!mq || !mq.matches) { return; }
            var items = Array.prototype.filter.call(row.children, function (el) { return el.offsetParent && (el.matches('.btn:not(.btn-close)') || el.matches('.dropdown')); });
            if (items.length < 2) { return; }
            var long = items.some(function (el) { var b = el.matches('.dropdown') ? el.querySelector('.btn') : el; return b && b.scrollWidth > b.clientWidth + 1; });
            if (long) { row.classList.add('sm-btn-full'); }
        });
    }
    function later() { if (!queued) { queued = true; requestAnimationFrame(fit); } }
    function start() {
        fit();
        if (window.ResizeObserver) {                          /* buttons that appear or change later resize their row */
            var ro = new ResizeObserver(later);
            Array.prototype.forEach.call(document.querySelectorAll(SEL), function (row) { ro.observe(row); });
        }
        window.addEventListener('resize', later);
        window.addEventListener('load', later);
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(later); }
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* Drawings: a text with a halo (paint-order stroke) is moved to the end of its group, so it is painted over the lines in
   that group and a line that crosses it breaks round it instead of running over the letters */
(function () {
    'use strict';
    if (!window.MutationObserver || !window.getComputedStyle) { return; }
    function haloed(t) {
        var cs = window.getComputedStyle(t);
        return /^stroke/.test(cs.paintOrder || '') && cs.stroke !== 'none' && parseFloat(cs.strokeWidth) >= 2;
    }
    function lift(svg) {
        Array.prototype.forEach.call(svg.querySelectorAll('text'), function (t) {
            if (t.closest('defs, clipPath, pattern, marker, mask, symbol') || !t.nextElementSibling || !haloed(t)) { return; }
            t.parentNode.appendChild(t);
        });
    }
    /* An arrow's own line stops just inside its head, short of the point, so the line never shows past the sides of the
       head. A head is a filled triangle with no outline. Its line has the same colour and runs into it along its axis. */
    function corners(el) {
        var a = [], tag = el.tagName.toLowerCase(), n, k;
        if (tag === 'polygon') {
            n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
            for (k = 0; k + 1 < n.length; k += 2) { a.push([n[k], n[k + 1]]); }
        } else if (tag === 'path') {
            var d = el.getAttribute('d') || '', t, c = '', x = 0, y = 0;
            if (/[^MLHVZmlhvz0-9.eE+\-\s,]/.test(d)) { return null; }
            t = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
            for (k = 0; k < t.length;) {
                if (/[a-zA-Z]/.test(t[k])) { c = t[k++]; if (/z/i.test(c)) { continue; } }
                var rel = c === c.toLowerCase(), C = c.toUpperCase();
                if (C === 'M' || C === 'L') { x = (rel ? x : 0) + +t[k++]; y = (rel ? y : 0) + +t[k++]; if (C === 'M') { c = rel ? 'l' : 'L'; } }
                else if (C === 'H') { x = (rel ? x : 0) + +t[k++]; }
                else if (C === 'V') { y = (rel ? y : 0) + +t[k++]; }
                else { return null; }
                a.push([x, y]);
            }
        } else { return null; }
        if (a.length === 4 && Math.abs(a[3][0] - a[0][0]) < 1e-6 && Math.abs(a[3][1] - a[0][1]) < 1e-6) { a.pop(); }
        if (a.length !== 3 || a.some(function (q) { return !isFinite(q[0]) || !isFinite(q[1]); })) { return null; }
        return a;
    }
    function toSvg(el, svg) { var m = el.getCTM(), s = svg.getCTM(); return m && s ? s.inverse().multiply(m) : null; }
    function trimArrows(svg) {
        var heads = [];
        Array.prototype.forEach.call(svg.querySelectorAll('polygon, path'), function (el) {
            if (el.closest('defs, clipPath, pattern, marker, mask, symbol')) { return; }
            var cs = window.getComputedStyle(el);
            if (cs.fill === 'none' || cs.stroke !== 'none' || cs.display === 'none') { return; }
            var v = corners(el), M = v && toSvg(el, svg);
            if (!M) { return; }
            v = v.map(function (q) { var p = new DOMPoint(q[0], q[1]).matrixTransform(M); return [p.x, p.y]; });
            function len(i, j) { return Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1]); }
            var s = [len(1, 2), len(0, 2), len(0, 1)], k = s.indexOf(Math.min.apply(null, s)), tip = v[k];
            var o = v.filter(function (q, i) { return i !== k; }), bx = (o[0][0] + o[1][0]) / 2, by = (o[0][1] + o[1][1]) / 2;
            var L = Math.hypot(bx - tip[0], by - tip[1]), hw = s[k] / 2;
            if (L < 2 || L > 30 || hw < 0.8 || hw > 0.56 * L) { return; }
            heads.push({ tip: tip, L: L, hw: hw, ux: (bx - tip[0]) / L, uy: (by - tip[1]) / L, col: cs.fill });
        });
        if (!heads.length) { return; }
        var cols = heads.map(function (h) { return h.col; });
        Array.prototype.forEach.call(svg.querySelectorAll('line, path, polyline'), function (el) {
            if (el.closest('defs, clipPath, pattern, marker, mask, symbol')) { return; }
            var cs = window.getComputedStyle(el), tag = el.tagName.toLowerCase();
            if (cs.stroke === 'none' || cols.indexOf(cs.stroke) < 0 || cs.display === 'none') { return; }
            if (el.hasAttribute('data-trim')) {             /* trimmed before: again only when the drawing has changed it */
                if (el.getAttribute('data-trim') === (el.getAttribute('d') || '')) { return; }
                el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; el.removeAttribute('data-trim');
            }
            var M = toSvg(el, svg), total;
            if (!M) { return; }
            try { total = el.getTotalLength(); } catch (e) { return; }
            if (!(total > 1)) { return; }
            var w = (parseFloat(cs.strokeWidth) || 1) * (Math.hypot(M.a, M.b) || 1);
            function at(d) { var p = el.getPointAtLength(Math.max(0, Math.min(total, d))), q = new DOMPoint(p.x, p.y).matrixTransform(M); return [q.x, q.y]; }
            var cut = [0, 0];
            [0, 1].forEach(function (end) {
                var E = at(end ? total : 0), B = at(end ? total - 2 : 2), dl = Math.hypot(E[0] - B[0], E[1] - B[1]);
                if (dl < 0.5) { return; }
                heads.forEach(function (h) {
                    if (h.col !== cs.stroke) { return; }
                    function ax(P) { return (P[0] - h.tip[0]) * h.ux + (P[1] - h.tip[1]) * h.uy; }
                    var a = ax(E), p = Math.abs((E[1] - h.tip[1]) * h.ux - (E[0] - h.tip[0]) * h.uy);
                    if (a < -1.5 || a > h.L - 0.5 || p > h.hw * Math.max(a, 0) / h.L + w / 2 + 1) { return; }
                    if (((E[0] - B[0]) * -h.ux + (E[1] - B[1]) * -h.uy) / dl < 0.5) { return; }   /* it runs toward the point */
                    var want = Math.max(h.L - Math.min(1, 0.2 * h.L), w / 2 * h.L / h.hw + 0.5);    /* where the head is wide enough */
                    for (var c = 0, hit = false; c < 4 * h.L && c <= total; c += 0.25) {
                        if (ax(at(end ? total - c : c)) >= want) { hit = true; break; }
                    }
                    if (hit) { cut[end] = Math.max(cut[end], c); }
                });
            });
            var c0 = cut[0], c1 = cut[1], tl = total;
            if (!(c0 > 0.02 || c1 > 0.02)) { return; }
            if (c0 + c1 > tl - 0.5) { el.style.display = 'none'; return; }   /* the heads cover it all */
            var pts = straight(el, tag);
            if (pts) { setStraight(el, tag, cutPts(pts, c0, c1)); return; }
            if (window.getComputedStyle(el).strokeDasharray !== 'none') { return; }   /* a dashed curve keeps its dashes */
            el.style.strokeDasharray = (tl - c0 - c1).toFixed(2) + ' ' + (tl + 10).toFixed(2);
            el.style.strokeDashoffset = (-c0).toFixed(2);
            el.setAttribute('data-trim', el.getAttribute('d') || '');
        });
    }
    /* the corners of a line, a polyline or a path of straight pieces in one run, in its own units */
    function straight(el, tag) {
        if (tag === 'line') { return [[+el.getAttribute('x1') || 0, +el.getAttribute('y1') || 0], [+el.getAttribute('x2') || 0, +el.getAttribute('y2') || 0]]; }
        if (tag === 'polyline') {
            var n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), a = [];
            for (var i = 0; i + 1 < n.length; i += 2) { a.push([n[i], n[i + 1]]); }
            return a.length > 1 && a.every(function (q) { return isFinite(q[0]) && isFinite(q[1]); }) ? a : null;
        }
        var d = el.getAttribute('d') || '';
        if (/[^MLHVmlhv0-9.eE+\-\s,]/.test(d) || (d.match(/[Mm]/g) || []).length !== 1) { return null; }
        var t = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [], b = [], c = '', x = 0, y = 0;
        for (var k = 0; k < t.length;) {
            if (/[a-zA-Z]/.test(t[k])) { c = t[k++]; }
            var rel = c === c.toLowerCase(), C = c.toUpperCase();
            if (C === 'M' || C === 'L') { x = (rel ? x : 0) + +t[k++]; y = (rel ? y : 0) + +t[k++]; if (C === 'M') { c = rel ? 'l' : 'L'; } }
            else if (C === 'H') { x = (rel ? x : 0) + +t[k++]; }
            else if (C === 'V') { y = (rel ? y : 0) + +t[k++]; }
            else { return null; }
            b.push([x, y]);
        }
        return b.length > 1 && b.every(function (q) { return isFinite(q[0]) && isFinite(q[1]); }) ? b : null;
    }
    function setStraight(el, tag, a) {
        function r(v) { return +v.toFixed(2); }
        if (tag === 'line') { el.setAttribute('x1', r(a[0][0])); el.setAttribute('y1', r(a[0][1])); el.setAttribute('x2', r(a[a.length - 1][0])); el.setAttribute('y2', r(a[a.length - 1][1])); }
        else if (tag === 'polyline') { el.setAttribute('points', a.map(function (q) { return r(q[0]) + ',' + r(q[1]); }).join(' ')); }
        else { el.setAttribute('d', 'M' + a.map(function (q) { return r(q[0]) + ' ' + r(q[1]); }).join('L')); }
    }
    /* the same run, shorter by c0 at its start and c1 at its end */
    function cutPts(a, c0, c1) {
        function fromStart(p, c) {
            for (var i = 0; i + 1 < p.length; i++) {
                var l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
                if (c < l || i + 2 === p.length) { var t = l > 0 ? Math.min(1, c / l) : 0; return [[p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]].concat(p.slice(i + 1)); }
                c -= l;
            }
            return p;
        }
        var b = c0 > 0 ? fromStart(a, c0) : a.slice();
        if (c1 > 0) { b = fromStart(b.slice().reverse(), c1).reverse(); }
        return b;
    }
    function svgsOf(n) {
        var out = [];
        if (n.nodeType !== 1) { return out; }
        if (n.tagName.toLowerCase() === 'svg') { out.push(n); } else if (n.closest && n.closest('svg')) { out.push(n.closest('svg')); }
        if (n.querySelectorAll) { Array.prototype.push.apply(out, n.querySelectorAll('svg')); }
        return out;
    }
    var mo = new MutationObserver(function (list) {
        var seen = [];
        list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { svgsOf(n).forEach(function (s) { if (seen.indexOf(s) < 0) { seen.push(s); } }); }); });
        seen.forEach(function (s) { lift(s); try { trimArrows(s); } catch (e) { /* a drawing the browser cannot measure stays as it is */ } });
        mo.takeRecords();                                    /* the moves made here are not new drawings */
    });
    function start() { svgsOf(document.body).forEach(function (s) { lift(s); try { trimArrows(s); } catch (e) { /* as above */ } }); mo.observe(document.body, { childList: true, subtree: true }); }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* ── A key under a drawing that has none of its own: built from the parts, loads and lines the drawing uses, the same
   swatches and wording on every page, and kept up to date as the drawing changes ── */
(function () {
    'use strict';
    var KEYS = [
        { sw: 'ax-part', t: 'Parts', c: ['wd-part', 'wd-part2', 'fw-ring', 'bc-rotor', 'bc-shoe', 'bc-hub', 'ps-screw', 'bk-strut', 'sh-ring', 'sh-face', 'pb-shaft', 'pb-house', 'rb-ring', 'rb-roll', 'fl-plate'] },
        { sw: 'ax-part-b', t: 'Second part', c: ['sh-b1', 'sh-b2', 'sh-b3', 'sh-b4', 'sh-b5', 'sh-b6', 'sh-b7', 'sh-b8', 'sh-b9', 'sh-b10', 'sh-b11', 'sh-b12', 'sh-b13'] },
        { sw: 'ax-key', t: { 'pn-pin': 'Pin', 'ps-nut': 'Nut', 'bs-nut': 'Nut', 'pb-bush': 'Bush', 'pb-pad': 'Pad' }, c: ['pn-pin', 'ps-nut', 'bs-nut', 'pb-bush', 'pb-pad'] },
        { sw: 'ax-lining', t: 'Lining', c: ['bc-lining', 'bc-band'] },
        { sw: 'ax-liquid', t: 'Liquid', c: ['fl-water', 'fl-pipewater', 'fl-jet'] },
        { sw: 'ax-oil', t: 'Oil film', c: ['pb-oil'] },
        { sw: 'ax-press', t: 'Pressure', c: ['pb-press', 'fl-press'] },
        { sw: 'ax-pump', t: 'Pump', c: ['pu-on'] },
        { ln: 'ax-load', t: 'Flow', c: ['pu-flow'] },
        { ln: 'ax-min', t: 'Minimum level', c: ['pu-min'] },
        { ln: 'ax-load', t: 'Loads', c: ['wd-load', 'wd-loadhead', 'wd-loadarc', 'sh-ringload', 'fl-force'] },
        { ln: 'ax-defl', t: 'Deflected shape', c: ['pl-defl', 'bk-mode'] },
        { ln: 'ax-hidden', t: 'Hidden edges', c: ['wd-hidden', 'cd-hidden'] }
    ];
    function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
    function build(stage) {
        if ((stage.parentNode || stage).querySelector('.sm-legend:not([data-auto])')) { return; }
        var old = stage.querySelector('.sm-legend[data-auto]');
        /* a drawing with a key of its own inside it keeps that key */
        var svgs = [].filter.call(stage.querySelectorAll('svg'), function (s) { return !s.querySelector('[class*="grid"]') && s.getBoundingClientRect().width > 60; });
        var own = svgs.some(function (s) { var f = s.closest('figure'); return f && stage.contains(f) && f.querySelector('.sm-sw, .sm-ln'); });
        var items = [], last = null;
        if (!own && svgs.length) {
            var has = {};
            svgs.forEach(function (s) { [].forEach.call(s.querySelectorAll('[class]'), function (e) { (e.getAttribute('class') || '').split(/\s+/).forEach(function (k) { has[k] = true; }); }); });
            KEYS.forEach(function (K) {
                var hit = K.c.filter(function (k) { return has[k]; })[0];
                var two = K.sw === 'ax-part' && /sh-b\d/.test(Object.keys(has).join(' '));
                if (hit) { items.push('<li><span class="' + (K.sw ? 'sm-sw ' + K.sw : 'sm-ln ' + K.ln) + '"></span>' + esc(two ? 'First part' : typeof K.t === 'string' ? K.t : K.t[hit]) + '</li>'); }
            });
            last = svgs[svgs.length - 1];
        }
        var html = items.length >= 2 ? items.join('') : '';
        if (!html) { if (old) { old.remove(); } return; }
        if (old && old.getAttribute('data-sig') === html) { return; }
        if (old) { old.remove(); }
        var host = last; while (host && host.parentNode !== stage) { host = host.parentNode; }
        if (!host) { return; }
        var ul = document.createElement('ul');
        ul.className = 'sm-legend small text-body-secondary mt-2'; ul.setAttribute('data-auto', ''); ul.setAttribute('data-sig', html); ul.innerHTML = html;
        host.parentNode.insertBefore(ul, host.nextSibling);
    }
    function run() { [].forEach.call(document.querySelectorAll('#main .sm-plate'), function (st) { try { build(st); } catch (e) { /* a key is a help, never a fault */ } }); }
    var t = null;
    function soon() { if (t) { return; } t = setTimeout(function () { t = null; run(); }, 60); }
    function start() { run(); if (window.MutationObserver) { [].forEach.call(document.querySelectorAll('#main .sm-plate'), function (st) { new MutationObserver(function (recs) { if (recs.some(function (r) { return !(r.target.closest && r.target.closest('.sm-legend[data-auto]')) && ![].some.call(r.addedNodes, function (n) { return n.nodeType === 1 && n.hasAttribute('data-auto'); }); })) { soon(); } }).observe(st, { childList: true, subtree: true }); }); } }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
