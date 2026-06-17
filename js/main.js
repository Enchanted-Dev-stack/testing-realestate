/* ============================================================
   MERIDIAN — scroll engine
   - Global scroll progress drives 3 persistent follower elements
   - Reveal on enter, count-up stats, horizontal pinned collection,
     parallax panels, marquee drift, nav state, mobile menu, form
   ============================================================ */
(function () {
    'use strict';

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };

    // ---------- Elements ----------
    var progressBar = document.getElementById('progressBar');
    var nav = document.getElementById('nav');
    var navToggle = document.getElementById('navToggle');
    var navLinks = document.getElementById('navLinks');
    var followersLayer = document.getElementById('followers');
    var orb = document.querySelector('[data-follower="orb"]');
    var ring = document.querySelector('[data-follower="ring"]');
    var blade = document.querySelector('[data-follower="blade"]');
    var collection = document.getElementById('collection');
    var collectionTrack = document.getElementById('collectionTrack');
    var marqueeTrack = document.getElementById('marqueeTrack');
    var panels = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));

    // Smoothed scroll progress (0..1) for organic follower motion
    var targetProgress = 0;
    var smoothProgress = 0;

    var vw = window.innerWidth;
    var vh = window.innerHeight;

    // ---------- Global progress ----------
    function computeProgress() {
        var max = document.documentElement.scrollHeight - vh;
        var y = window.pageYOffset || document.documentElement.scrollTop;
        targetProgress = max > 0 ? clamp(y / max, 0, 1) : 0;
        if (progressBar) progressBar.style.width = (targetProgress * 100) + '%';
    }

    // ---------- The 3 followers ----------
    // Each maps the eased global progress to a path of transforms so they
    // visibly travel, scale, rotate and shift across the WHOLE page.
    function renderFollowers(p) {
        if (prefersReduced || !followersLayer) return;

        // ORB: drifts from top-left down toward center-right, gently breathing
        if (orb) {
            var ox = lerp(-vw * 0.12, vw * 0.62, p);
            var oy = lerp(-vh * 0.05, vh * 0.72, p) + Math.sin(p * Math.PI * 2) * vh * 0.05;
            var oScale = lerp(0.8, 1.5, Math.sin(p * Math.PI)); // grows then shrinks
            var oHue = lerp(0, 40, p);
            orb.style.transform = 'translate3d(' + ox + 'px,' + oy + 'px,0) scale(' + oScale + ')';
            orb.style.opacity = lerp(0.9, 0.55, p);
            orb.style.filter = 'hue-rotate(' + oHue + 'deg)';
        }

        // RING: stays near center, rotates continuously and pulses scale with hue shift
        if (ring) {
            var rRot = p * 540;                       // 1.5 turns over the page
            var rScale = lerp(0.7, 2.2, p);           // expands as you descend
            var rx = lerp(-vw * 0.18, vw * 0.18, Math.sin(p * Math.PI));
            ring.style.transform = 'translate(-50%,-50%) translate3d(' + rx + 'px,0,0) rotate(' + rRot + 'deg) scale(' + rScale + ')';
            ring.style.opacity = lerp(0.55, 0.18, p);
        }

        // BLADE: sweeps from right edge across to the left, tilting as it goes
        if (blade) {
            var bx = lerp(vw * 0.05, -vw * 0.78, p);
            var by = lerp(-vh * 0.1, vh * 0.25, p);
            var bRot = lerp(8, -26, p);
            blade.style.transform = 'translate3d(' + bx + 'px,' + by + 'px,0) rotate(' + bRot + 'deg)';
            blade.style.opacity = lerp(0.35, 0.7, Math.sin(p * Math.PI));
        }
    }

    // ---------- Horizontal pinned collection ----------
    // While the tall .collection section is in view, translate the track
    // horizontally in proportion to how far we've scrolled through it.
    function renderCollection() {
        if (!collection || !collectionTrack) return;
        var rect = collection.getBoundingClientRect();
        var total = collection.offsetHeight - vh; // scrollable distance within pin
        if (total <= 0) return;
        var progressed = clamp(-rect.top / total, 0, 1);
        var maxShift = Math.max(0, collectionTrack.scrollWidth - vw + 80);
        collectionTrack.style.transform = 'translate3d(' + (-progressed * maxShift) + 'px,0,0)';
    }

    // ---------- Parallax panels ----------
    function renderParallax() {
        if (prefersReduced) return;
        for (var i = 0; i < panels.length; i++) {
            var el = panels[i];
            var speed = parseFloat(el.getAttribute('data-parallax')) || 0;
            var rect = el.getBoundingClientRect();
            var center = rect.top + rect.height / 2;
            var offset = (center - vh / 2) * speed;
            var fill = el.querySelector('.panel__fill');
            if (fill) fill.style.transform = 'translate3d(0,' + offset + 'px,0)';
        }
    }

    // ---------- Marquee drift (tie speed slightly to scroll) ----------
    var marqueeX = 0;
    function renderMarquee(dt) {
        if (!marqueeTrack || prefersReduced) return;
        marqueeX -= dt * 0.04; // base drift
        var half = marqueeTrack.scrollWidth / 2;
        if (half > 0 && -marqueeX >= half) marqueeX += half;
        marqueeTrack.style.transform = 'translate3d(' + marqueeX + 'px,0,0)';
    }

    // ---------- Main RAF loop ----------
    var lastT = performance.now();
    function loop(now) {
        var dt = now - lastT; lastT = now;
        smoothProgress = lerp(smoothProgress, targetProgress, 0.08);
        renderFollowers(smoothProgress);
        renderCollection();
        renderParallax();
        renderMarquee(dt);
        requestAnimationFrame(loop);
    }

    // ---------- Nav scroll state ----------
    function onScroll() {
        computeProgress();
        if (nav) nav.classList.toggle('is-scrolled', window.pageYOffset > 40);
    }

    // ---------- Reveal on enter ----------
    function initReveal() {
        var els = document.querySelectorAll('[data-reveal]');
        if (prefersReduced || !('IntersectionObserver' in window)) {
            els.forEach(function (el) { el.classList.add('is-in'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add('is-in');
                    io.unobserve(e.target);
                }
            });
        }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
        els.forEach(function (el, i) {
            // small stagger for siblings
            el.style.transitionDelay = (i % 6) * 60 + 'ms';
            io.observe(el);
        });
    }

    // ---------- Count-up stats ----------
    function initCounters() {
        var nums = document.querySelectorAll('[data-count]');
        if (!('IntersectionObserver' in window)) {
            nums.forEach(function (n) { n.textContent = n.getAttribute('data-count') + (n.getAttribute('data-suffix') || ''); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                var el = e.target;
                var target = parseInt(el.getAttribute('data-count'), 10);
                var suffix = el.getAttribute('data-suffix') || '';
                var dur = 1600, start = null;
                function tick(ts) {
                    if (!start) start = ts;
                    var t = clamp((ts - start) / dur, 0, 1);
                    var eased = 1 - Math.pow(1 - t, 3);
                    el.textContent = Math.round(eased * target) + suffix;
                    if (t < 1) requestAnimationFrame(tick);
                }
                requestAnimationFrame(tick);
                io.unobserve(el);
            });
        }, { threshold: 0.5 });
        nums.forEach(function (n) { io.observe(n); });
    }

    // ---------- Mobile menu ----------
    function initMenu() {
        if (!navToggle) return;
        navToggle.addEventListener('click', function () {
            var open = nav.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            document.body.style.overflow = open ? 'hidden' : '';
        });
        navLinks.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', function () {
                nav.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
                document.body.style.overflow = '';
            });
        });
    }

    // ---------- Hero line entrance ----------
    function initHero() {
        var lines = document.querySelectorAll('[data-hero-line]');
        lines.forEach(function (line, i) {
            line.style.transform = 'translateY(110%)';
            line.style.transition = 'transform 1.1s cubic-bezier(0.16,1,0.3,1)';
            line.style.transitionDelay = (0.15 + i * 0.12) + 's';
        });
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                lines.forEach(function (line) { line.style.transform = 'none'; });
            });
        });
    }

    // ---------- Form ----------
    function initForm() {
        var form = document.getElementById('contactForm');
        var note = document.getElementById('formNote');
        if (!form) return;
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var btn = form.querySelector('button[type="submit"]');
            var original = btn.textContent;
            btn.textContent = 'Enquiry sent ✓';
            btn.style.background = 'var(--accent)';
            if (note) note.textContent = 'Thank you — this is a demo, so nothing was actually sent.';
            setTimeout(function () {
                btn.textContent = original;
                btn.style.background = '';
                form.reset();
                if (note) note.textContent = 'Demo form — submissions are not delivered.';
            }, 2600);
        });
    }

    // ---------- Resize ----------
    function onResize() {
        vw = window.innerWidth;
        vh = window.innerHeight;
        computeProgress();
    }

    // ---------- Init ----------
    function init() {
        if (!prefersReduced) initHero();
        initReveal();
        initCounters();
        initMenu();
        initForm();
        computeProgress();
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        requestAnimationFrame(loop);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
