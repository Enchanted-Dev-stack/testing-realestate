/* ============================================
   PRESTIGE ESTATES - Main JavaScript
   Intersection Observer fallback, smooth scroll,
   mobile menu, and scroll progress indicator
   ============================================ */

(function () {
    'use strict';

    // ----- DOM Elements -----
    const scrollProgress = document.getElementById('scrollProgress');
    const navbar = document.getElementById('navbar');
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('navLinks');
    const scrollContainer = document.getElementById('scrollContainer');
    const contactForm = document.getElementById('contactForm');
    const sections = document.querySelectorAll('.section');
    const navAnchors = document.querySelectorAll('.nav-links a');

    // ----- Scroll Progress Indicator -----
    function updateScrollProgress() {
        var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        var scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        var progress = (scrollTop / scrollHeight) * 100;

        // Only update via JS if CSS scroll-driven animations are not supported
        if (!CSS.supports('animation-timeline', 'scroll()')) {
            scrollProgress.style.width = progress + '%';
        }
    }

    // ----- Navbar Scroll Effect -----
    function handleNavbarScroll() {
        var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        if (scrollTop > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }

    // ----- Active Navigation Link -----
    function updateActiveNavLink() {
        var scrollPosition = window.pageYOffset + window.innerHeight / 3;

        sections.forEach(function (section) {
            var sectionTop = section.offsetTop;
            var sectionHeight = section.offsetHeight;
            var sectionId = section.getAttribute('id');

            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                navAnchors.forEach(function (anchor) {
                    anchor.classList.remove('active');
                    if (anchor.getAttribute('href') === '#' + sectionId) {
                        anchor.classList.add('active');
                    }
                });
            }
        });
    }

    // ----- Mobile Menu Toggle -----
    function openMobileMenu() {
        hamburger.classList.add('active');
        navLinks.classList.add('open');
        hamburger.setAttribute('aria-expanded', 'true');
        navLinks.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';

        // Focus first link in menu
        var firstLink = navLinks.querySelector('a');
        if (firstLink) firstLink.focus();
    }

    function closeMobileMenu() {
        hamburger.classList.remove('active');
        navLinks.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        navLinks.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        hamburger.focus();
    }

    function toggleMobileMenu() {
        if (navLinks.classList.contains('open')) {
            closeMobileMenu();
        } else {
            openMobileMenu();
        }
    }

    // Initialize ARIA attributes
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-controls', 'navLinks');
    navLinks.setAttribute('aria-hidden', 'true');

    hamburger.addEventListener('click', toggleMobileMenu);

    // Close menu when a nav link is clicked
    navAnchors.forEach(function (anchor) {
        anchor.addEventListener('click', function () {
            closeMobileMenu();
        });
    });

    // Close menu on Escape key
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && navLinks.classList.contains('open')) {
            closeMobileMenu();
        }
    });

    // Focus trap within open mobile menu
    navLinks.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab' || !navLinks.classList.contains('open')) return;

        var focusableElements = navLinks.querySelectorAll('a, button');
        if (focusableElements.length === 0) return;

        var firstFocusable = focusableElements[0];
        var lastFocusable = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
            if (document.activeElement === firstFocusable) {
                e.preventDefault();
                lastFocusable.focus();
            }
        } else {
            if (document.activeElement === lastFocusable) {
                e.preventDefault();
                firstFocusable.focus();
            }
        }
    });

    // Close menu on outside click
    document.addEventListener('click', function (e) {
        if (navLinks.classList.contains('open') &&
            !navLinks.contains(e.target) &&
            !hamburger.contains(e.target)) {
            closeMobileMenu();
        }
    });

    // ----- Smooth Scroll Navigation -----
    navAnchors.forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            var targetId = this.getAttribute('href');
            var targetSection = document.querySelector(targetId);

            if (targetSection) {
                var navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 0;
                var offsetTop = targetSection.offsetTop - navHeight;

                // Temporarily disable scroll-snap during programmatic scroll
                var container = document.getElementById('scrollContainer');
                container.style.scrollSnapType = 'none';

                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });

                // Re-enable scroll-snap after scrolling finishes
                setTimeout(function () {
                    container.style.scrollSnapType = '';
                }, 1000);
            }
        });
    });

    // ----- Intersection Observer Fallback -----
    // Only applies if the browser does not support CSS scroll-driven animations
    function initIntersectionObserver() {
        if (CSS.supports('animation-timeline', 'scroll()')) {
            // Browser supports scroll-driven animations natively, no fallback needed
            // But still make elements visible for the CSS animations
            return;
        }

        var observerOptions = {
            root: null,
            rootMargin: '0px 0px -10% 0px',
            threshold: 0.1
        };

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    // Once visible, stop observing for performance
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        // Observe all elements that should animate on scroll
        var animateElements = document.querySelectorAll('.animate-on-scroll');
        animateElements.forEach(function (el) {
            observer.observe(el);
        });
    }

    // ----- Parallax Effect for Hero (fallback for non-scroll-timeline browsers) -----
    function initParallaxFallback() {
        if (CSS.supports('animation-timeline', 'scroll()')) {
            return;
        }

        var shapes = document.querySelectorAll('.hero-bg-shapes .shape');

        function updateParallax() {
            var scrollTop = window.pageYOffset;
            shapes.forEach(function (shape, index) {
                var speed = 0.3 + (index * 0.1);
                var yPos = scrollTop * speed;
                shape.style.transform = 'translateY(' + yPos + 'px)';
            });
        }

        window.addEventListener('scroll', function () {
            requestAnimationFrame(updateParallax);
        }, { passive: true });
    }

    // ----- Contact Form Handler -----
    if (contactForm) {
        var formStatus = document.getElementById('formStatus');

        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();

            var formData = new FormData(contactForm);
            var name = formData.get('name');

            // Simple visual feedback (no actual backend - this is a demo form)
            var submitBtn = contactForm.querySelector('button[type="submit"]');
            var originalText = submitBtn.textContent;
            submitBtn.textContent = 'Message Sent!';
            submitBtn.style.background = 'linear-gradient(135deg, #4caf50, #2e7d32)';
            submitBtn.disabled = true;

            // Update aria-live region for screen reader announcement
            if (formStatus) {
                formStatus.textContent = 'Your message has been sent successfully. Note: this is a demo form and messages are not delivered.';
            }

            setTimeout(function () {
                submitBtn.textContent = originalText;
                submitBtn.style.background = '';
                submitBtn.disabled = false;
                contactForm.reset();
                if (formStatus) {
                    formStatus.textContent = '';
                }
            }, 3000);
        });
    }

    // ----- Scroll Event Listeners -----
    var ticking = false;

    window.addEventListener('scroll', function () {
        if (!ticking) {
            requestAnimationFrame(function () {
                updateScrollProgress();
                handleNavbarScroll();
                updateActiveNavLink();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });

    // ----- Initialize -----
    function init() {
        initIntersectionObserver();
        initParallaxFallback();
        updateScrollProgress();
        handleNavbarScroll();
        updateActiveNavLink();
    }

    // Run on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
