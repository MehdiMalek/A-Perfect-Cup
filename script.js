(() => {
    'use strict';

    const root = document.documentElement;
    const header = document.querySelector('.site-header');
    const nav = document.getElementById('main-nav');
    const menuToggle = document.querySelector('.menu-toggle');
    const langButtons = document.querySelectorAll('.lang-btn');

    const TITLES = {
        en: 'Barista - Coffee Shop',
        fa: 'باریستا - کافه'
    };

    /* ---------------------------------------------------------------
       Language switching (EN <-> FA) with RTL support
       --------------------------------------------------------------- */
    function applyLanguage(lang) {
        const isFa = lang === 'fa';
        const year = new Date().getFullYear();

        root.lang = lang;
        root.dir = isFa ? 'rtl' : 'ltr';
        document.title = TITLES[lang];

        langButtons.forEach(btn => {
            const active = btn.dataset.lang === lang;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        document.querySelectorAll('[data-en][data-fa]').forEach(el => {
            el.textContent = (isFa ? el.dataset.fa : el.dataset.en).replace('{year}', year);
        });

        document.querySelectorAll('[data-alt-en][data-alt-fa]').forEach(img => {
            img.alt = isFa ? img.dataset.altFa : img.dataset.altEn;
        });

        updateToggleLabel(lang);

        try {
            localStorage.setItem('preferredLang', lang);
        } catch (e) {
            /* storage can be blocked (private mode) - ignore */
        }
    }

    function updateToggleLabel(lang) {
        if (!menuToggle) return;
        const open = menuToggle.getAttribute('aria-expanded') === 'true';
        if (open) {
            menuToggle.setAttribute('aria-label', lang === 'fa' ? 'بستن منو' : 'Close menu');
        } else {
            menuToggle.setAttribute('aria-label', menuToggle.dataset['label' + (lang === 'fa' ? 'Fa' : 'En')]);
        }
    }

    langButtons.forEach(btn => {
        btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
    });

    let savedLang = 'en';
    try {
        savedLang = localStorage.getItem('preferredLang') || 'en';
    } catch (e) {
        /* ignore */
    }
    applyLanguage(savedLang === 'fa' ? 'fa' : 'en');

    /* ---------------------------------------------------------------
       Mobile menu
       --------------------------------------------------------------- */
    function setMenu(open) {
        if (!menuToggle || !nav) return;
        nav.classList.toggle('is-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        updateToggleLabel(root.lang);
    }

    menuToggle?.addEventListener('click', () => {
        setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    // close after choosing a link
    nav?.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenu(false));
    });

    // close on Escape or when clicking outside
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') setMenu(false);
    });

    document.addEventListener('click', e => {
        if (!header.contains(e.target)) setMenu(false);
    });

    // reset when growing back to desktop width
    window.matchMedia('(min-width: 769px)').addEventListener('change', e => {
        if (e.matches) setMenu(false);
    });

    /* ---------------------------------------------------------------
       Parallax (image moves slower than the page)
       --------------------------------------------------------------- */
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const parallaxItems = [...document.querySelectorAll('.parallax-image')]
        .map(box => ({ box, img: box.querySelector('img') }))
        .filter(item => item.img);

    function updateParallax() {
        const vh = window.innerHeight;

        parallaxItems.forEach(({ box, img }) => {
            const rect = box.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > vh) return;   // off-screen

            const maxShift = rect.height * 0.12;            // image has 12.5% extra on each side
            const shift = (vh / 2 - (rect.top + rect.height / 2)) * 0.12;
            const clamped = Math.max(-maxShift, Math.min(maxShift, shift));
            img.style.transform = `translate3d(0, ${clamped.toFixed(1)}px, 0)`;
        });
    }

    /* ---------------------------------------------------------------
       Scroll handling (one throttled listener for everything)
       --------------------------------------------------------------- */
    let ticking = false;

    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            header.classList.toggle('is-scrolled', window.scrollY > 50);
            if (!reduceMotion.matches) updateParallax();
            ticking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    /* ---------------------------------------------------------------
       Broken images: hide the broken icon, the gradient behind shows instead
       --------------------------------------------------------------- */
    document.querySelectorAll('img').forEach(img => {
        const markBroken = () => img.classList.add('is-broken');
        img.addEventListener('error', markBroken);
        if (img.complete && img.naturalWidth === 0 && img.currentSrc) markBroken();
    });
})();
