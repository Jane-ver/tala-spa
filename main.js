/* =========================================================
   TALA — Motion Choreography, Parallax & Complex Sliders
   Lenis smooth scroll + GSAP ScrollTrigger
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const isSnapshot = new URLSearchParams(window.location.search).has("snapshot");
  if (isSnapshot) {
    document.documentElement.classList.add("is-snapshot");
    const pre = document.getElementById("preloader");
    if (pre) pre.style.display = "none";
  }

  const hasGSAP = !isSnapshot && typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    window.addEventListener("load", () => ScrollTrigger.refresh());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  }

  /* ---------------------------------------------------------
     1. LENIS SMOOTH SCROLL
     --------------------------------------------------------- */
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  /* Anchor smooth scroll */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMobileMenu();
      if (lenis) {
        lenis.scrollTo(target, { offset: -64 });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  /* ---------------------------------------------------------
     2. OPENING CURTAIN & HERO REVEAL
     --------------------------------------------------------- */
  const preloader = document.getElementById("preloader");
  if (hasGSAP && preloader) {
    const tl = gsap.timeline({
      onComplete: () => {
        preloader.style.display = "none";
      },
    });

    tl.to(".preloader__bar", {
      scaleX: 1,
      duration: 0.7,
      ease: "power3.inOut",
    })
      .to(".preloader__inner", {
        opacity: 0,
        y: -12,
        duration: 0.3,
        ease: "power2.in",
      })
      .to(
        preloader,
        {
          clipPath: "inset(0 0 100% 0)",
          duration: 0.85,
          ease: "expo.inOut",
        },
        "-=0.1"
      )
      .to(
        "#heroBgImg",
        {
          scale: 1,
          duration: 1.4,
          ease: "expo.out",
        },
        "-=0.7"
      )
      .from(
        ".hero__title .line-inner",
        {
          yPercent: 110,
          duration: 1.0,
          stagger: 0.12,
          ease: "expo.out",
        },
        "-=1.05"
      )
      .from(
        ".hero .reveal-fade",
        {
          opacity: 0,
          y: 18,
          duration: 0.8,
          stagger: 0.09,
          ease: "power3.out",
        },
        "-=0.7"
      );
  } else if (preloader) {
    preloader.style.display = "none";
  }

  /* ---------------------------------------------------------
     3. ADAPTIVE HEADER THEME (LIGHT / DARK SECTIONS)
     --------------------------------------------------------- */
  const header = document.getElementById("header");
  const darkSections = document.querySelectorAll('[data-theme="dark"]');

  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 40);

    let onDark = false;
    const probeY = 44;
    darkSections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom >= probeY) {
        onDark = true;
      }
    });
    header.classList.toggle("is-dark", onDark);
  }

  window.addEventListener("scroll", updateHeaderState, { passive: true });
  updateHeaderState();

  /* ---------------------------------------------------------
     3.5. SECTION 2: FULLSCREEN EXPAND INTERLUDE (NATIVE JS)
     Zero dependency on external CDN / GSAP so it never freezes
     --------------------------------------------------------- */
  const interludeSec = document.getElementById("interlude");
  const interludeFrame = document.getElementById("interludeFrame");
  const interludeImg = document.getElementById("interludeImg");
  const interludeContent = document.getElementById("interludeContent");

  if (!isSnapshot && interludeSec && interludeFrame && interludeImg && interludeContent) {
    let interludeRaf = 0;

    const updateInterlude = () => {
      interludeRaf = 0;
      const vh = window.innerHeight || 900;
      const rect = interludeSec.getBoundingClientRect();
      const startOffset = vh * 0.15;
      const travel = Math.max(1, startOffset + (interludeSec.offsetHeight - vh));
      const p = Math.min(1, Math.max(0, (startOffset - rect.top) / travel));

      const isMobile = window.innerWidth <= 640;
      const rawClip = Math.min(1, Math.max(0, p / 0.55));
      const tClip = rawClip < 0.5
        ? 2 * rawClip * rawClip
        : 1 - Math.pow(-2 * rawClip + 2, 2) / 2;

      const iy = (isMobile ? 8 : 10) * (1 - tClip);
      const ix = (isMobile ? 6 : 14) * (1 - tClip);
      const r = (isMobile ? 12 : 18) * (1 - tClip);
      const clipVal = `inset(${iy.toFixed(3)}% ${ix.toFixed(3)}% ${iy.toFixed(3)}% ${ix.toFixed(3)}% round ${r.toFixed(2)}px)`;

      interludeFrame.style.clipPath = clipVal;
      interludeFrame.style.webkitClipPath = clipVal;

      const scale = 1.14 - 0.14 * p;
      interludeImg.style.transform = `scale(${scale.toFixed(4)})`;

      const rawText = Math.min(1, Math.max(0, (p - 0.34) / 0.36));
      const tText = 1 - Math.pow(1 - rawText, 2);
      interludeContent.style.opacity = tText.toFixed(3);
      interludeContent.style.transform = `translateY(${((1 - tText) * 28).toFixed(2)}px)`;
    };

    const scheduleInterlude = () => {
      if (!interludeRaf) {
        interludeRaf = requestAnimationFrame(updateInterlude);
      }
    };

    window.addEventListener("scroll", scheduleInterlude, { passive: true });
    window.addEventListener("resize", scheduleInterlude, { passive: true });
    if (lenis) {
      lenis.on("scroll", scheduleInterlude);
    }
    updateInterlude();
  }

  /* ---------------------------------------------------------
     4. GSAP PARALLAX & FULLSCREEN EXPAND INTERLUDE
     --------------------------------------------------------- */
  if (hasGSAP) {
    /* Hero background parallax */
    const heroBgImg = document.getElementById("heroBgImg");
    if (heroBgImg) {
      gsap.to(heroBgImg, {
        yPercent: 12,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }

    /* Section 5: AURA Dark Banner Parallax + Wordmark */
    const auraBgImg = document.getElementById("auraBgImg");
    const auraWordmark = document.getElementById("auraWordmark");

    if (auraBgImg) {
      gsap.to(auraBgImg, {
        yPercent: 14,
        scale: 1,
        ease: "none",
        scrollTrigger: {
          trigger: "#certificates",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    }

    if (auraWordmark) {
      gsap.fromTo(
        auraWordmark,
        { y: 40, opacity: 0.3, letterSpacing: "0.26em" },
        {
          y: -18,
          opacity: 0.9,
          letterSpacing: "0.16em",
          ease: "none",
          scrollTrigger: {
            trigger: "#certificates",
            start: "top bottom",
            end: "center center",
            scrub: true,
          },
        }
      );
    }

    /* Section 7: Full-bleed Booking Banner Parallax */
    const bookingBannerImg = document.getElementById("bookingBannerImg");
    if (bookingBannerImg) {
      gsap.to(bookingBannerImg, {
        yPercent: 14,
        scale: 1,
        ease: "none",
        scrollTrigger: {
          trigger: "#booking-cta",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    }

    /* Subtle parallax inside slider image containers */
    document.querySelectorAll(".parallax-img").forEach((img) => {
      const parent = img.closest("section");
      if (!parent) return;
      gsap.fromTo(
        img,
        { yPercent: -6 },
        {
          yPercent: 6,
          ease: "none",
          scrollTrigger: {
            trigger: parent,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    });
  }

  /* ---------------------------------------------------------
     5. FULL-WIDTH 5-CARD EXPANDING ACCORDION
     --------------------------------------------------------- */
  const accCards = document.querySelectorAll("[data-acc-card]");
  accCards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      if (window.innerWidth <= 1024) return;
      accCards.forEach((c) => c.classList.toggle("is-expanded", c === card));
    });
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-booking]")) return;
      accCards.forEach((c) => c.classList.toggle("is-expanded", c === card));
    });
  });

  /* ---------------------------------------------------------
     6. COMPLEX SLIDER 1: WIDESCREEN CLIP-PATH WIPE + NEXT PREVIEW
     --------------------------------------------------------- */
  const cineSlides = document.querySelectorAll("[data-cine]");
  const cineTexts = document.querySelectorAll("[data-cine-text]");
  const cineCounter = document.getElementById("cineCounter");
  const cineProgressBar = document.getElementById("cineProgressBar");
  const cineNextImg = document.getElementById("cineNextImg");
  const cineNextNum = document.getElementById("cineNextNum");
  const cineNextTitle = document.getElementById("cineNextTitle");

  const cineMeta = [
    { img: "assets/images/journey-tea.jpg", num: "01", title: "Встреча и\u00A0травяной чай" },
    { img: "assets/images/hero-arch.jpg", num: "02", title: "Выбор масла и\u00A0давления" },
    { img: "assets/images/service-body.jpg", num: "03", title: "Сеанс в\u00A0закрытом кабинете" },
    { img: "assets/images/space-lounge.jpg", num: "04", title: "Отдых после массажа" },
  ];

  let cineIdx = 0;

  function setCineSlide(nextIdx) {
    const prevIdx = cineIdx;
    cineIdx = (nextIdx + cineSlides.length) % cineSlides.length;

    cineSlides.forEach((slide, i) => {
      slide.classList.remove("is-active", "is-prev");
      if (i === prevIdx && i !== cineIdx) slide.classList.add("is-prev");
      if (i === cineIdx) slide.classList.add("is-active");
    });

    cineTexts.forEach((t, i) => t.classList.toggle("is-active", i === cineIdx));

    if (cineCounter) cineCounter.textContent = `0${cineIdx + 1} / 0${cineSlides.length}`;
    if (cineProgressBar) cineProgressBar.style.width = `${((cineIdx + 1) / cineSlides.length) * 100}%`;

    const upcoming = (cineIdx + 1) % cineMeta.length;
    if (cineNextImg) cineNextImg.src = cineMeta[upcoming].img;
    if (cineNextNum) cineNextNum.textContent = cineMeta[upcoming].num;
    if (cineNextTitle) cineNextTitle.textContent = cineMeta[upcoming].title;
  }

  document.getElementById("cinePrev")?.addEventListener("click", () => setCineSlide(cineIdx - 1));
  document.getElementById("cineNext")?.addEventListener("click", () => setCineSlide(cineIdx + 1));
  document.getElementById("cineNextCard")?.addEventListener("click", () => setCineSlide(cineIdx + 1));

  /* ---------------------------------------------------------
     7. COMPLEX SLIDER 2: COUNTER-MOTION SPLIT SLIDER
     Horizontal image track + vertical counter-motion editorial card
     --------------------------------------------------------- */
  const splitVisualTrack = document.getElementById("splitVisualTrack");
  const splitPanelTrack = document.getElementById("splitPanelTrack");
  const splitTabs = document.querySelectorAll("[data-split]");
  const splitCount = document.getElementById("splitCount");
  const splitTotal = splitTabs.length;
  let splitIdx = 0;

  function setSplitSlide(nextIdx) {
    splitIdx = (nextIdx + splitTotal) % splitTotal;
    if (splitVisualTrack) {
      splitVisualTrack.style.transform = `translateX(-${splitIdx * 100}%)`;
    }
    if (splitPanelTrack) {
      splitPanelTrack.style.transform = `translateY(-${splitIdx * 310}px)`;
    }
    splitTabs.forEach((tab, i) => tab.classList.toggle("is-active", i === splitIdx));
    if (splitCount) splitCount.textContent = `0${splitIdx + 1} / 0${splitTotal}`;
  }

  splitTabs.forEach((tab) => {
    tab.addEventListener("click", () => setSplitSlide(Number(tab.getAttribute("data-split"))));
  });
  document.getElementById("splitPrev")?.addEventListener("click", () => setSplitSlide(splitIdx - 1));
  document.getElementById("splitNext")?.addEventListener("click", () => setSplitSlide(splitIdx + 1));

  /* ---------------------------------------------------------
     8. FULL MENU DRAWER + FILTERS
     --------------------------------------------------------- */
  const menuDrawer = document.getElementById("menuDrawer");
  const openMenuBtn = document.getElementById("openFullMenu");

  function openDrawer() {
    if (!menuDrawer) return;
    menuDrawer.classList.add("is-open");
    menuDrawer.setAttribute("aria-hidden", "false");
    if (lenis) lenis.stop();
  }

  function closeDrawer() {
    if (!menuDrawer) return;
    menuDrawer.classList.remove("is-open");
    menuDrawer.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
  }

  openMenuBtn?.addEventListener("click", openDrawer);
  menuDrawer?.querySelectorAll("[data-close-drawer]").forEach((el) => el.addEventListener("click", closeDrawer));

  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const cat = chip.getAttribute("data-filter");
      document.querySelectorAll(".filter-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
      document.querySelectorAll(".menu-item").forEach((item) => {
        item.hidden = cat !== "all" && item.getAttribute("data-cat") !== cat;
      });
    });
  });

  /* ---------------------------------------------------------
     9. BOOKING & CERTIFICATE MODAL
     --------------------------------------------------------- */
  const bookingModal = document.getElementById("bookingModal");
  const bookingService = document.getElementById("bookingService");
  const bookingForm = document.getElementById("bookingForm");
  const bookingSuccess = document.getElementById("bookingSuccess");
  const modalTitle = document.getElementById("bookingModalTitle");

  function openBookingModal(preset, isCert = false) {
    closeDrawer();
    closeMobileMenu();
    if (!bookingModal) return;
    if (bookingForm) bookingForm.hidden = false;
    if (bookingSuccess) bookingSuccess.hidden = true;
    if (modalTitle) modalTitle.textContent = isCert ? "Оформить сертификат TALA" : "Выбрать время в TALA";

    if (bookingService) {
      if (isCert) {
        bookingService.value = "Подарочный сертификат";
      } else if (preset) {
        const match = Array.from(bookingService.options).find((o) => o.value === preset);
        if (match) bookingService.value = preset;
      }
    }

    bookingModal.classList.add("is-open");
    bookingModal.setAttribute("aria-hidden", "false");
    if (lenis) lenis.stop();
  }

  function closeBookingModal() {
    if (!bookingModal) return;
    bookingModal.classList.remove("is-open");
    bookingModal.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
  }

  document.querySelectorAll("[data-open-booking]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openBookingModal(btn.getAttribute("data-open-booking") || "", false);
    });
  });

  document.querySelectorAll("[data-open-cert]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openBookingModal("Подарочный сертификат", true);
    });
  });

  bookingModal?.querySelectorAll("[data-close-modal]").forEach((el) => el.addEventListener("click", closeBookingModal));

  bookingForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    bookingForm.hidden = true;
    if (bookingSuccess) bookingSuccess.hidden = false;
  });

  /* ---------------------------------------------------------
     10. MOBILE MENU & MAGNETIC BUTTONS
     --------------------------------------------------------- */
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  function closeMobileMenu() {
    if (!mobileMenu || !burgerBtn) return;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    burgerBtn.setAttribute("aria-expanded", "false");
  }

  burgerBtn?.addEventListener("click", () => {
    const isOpen = mobileMenu.classList.toggle("is-open");
    mobileMenu.setAttribute("aria-hidden", String(!isOpen));
    burgerBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      closeBookingModal();
      closeMobileMenu();
    }
  });

  /* ---------------------------------------------------------
     11. INNER PAGES: CATALOG FILTERS & CERTIFICATE PREVIEW
     --------------------------------------------------------- */
  const catalogFilters = document.querySelectorAll("[data-cat-filter]");
  const catalogRows = document.querySelectorAll("#catalogList .cat-row");
  const catalogCount = document.getElementById("catalogCount");

  if (catalogFilters.length && catalogRows.length) {
    catalogFilters.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-cat-filter");
        catalogFilters.forEach((b) => b.classList.toggle("is-active", b === btn));
        let visible = 0;
        catalogRows.forEach((row) => {
          const match = cat === "all" || row.getAttribute("data-cat") === cat;
          row.hidden = !match;
          if (match) visible += 1;
        });
        if (catalogCount) {
          const word = visible === 1 ? "программа" : visible >= 2 && visible <= 4 ? "программы" : "программ";
          catalogCount.textContent = `${visible} ${word}`;
        }
      });
    });
  }

  const certPreviewAmount = document.getElementById("certPreviewAmount");
  const certPreviewFormat = document.getElementById("certPreviewFormat");

  document.querySelectorAll("[data-cert-format]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-cert-format]").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (certPreviewFormat) certPreviewFormat.textContent = btn.getAttribute("data-cert-format") || "";
    });
  });

  document.querySelectorAll("[data-cert-amount]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-cert-amount]").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (certPreviewAmount) certPreviewAmount.textContent = btn.getAttribute("data-cert-amount") || "";
    });
  });

  /* Sticky Stacking Rooms Scroll Depth Effect */
  const stackCards = document.querySelectorAll(".room-stack-card");
  if (hasGSAP && stackCards.length > 1) {
    stackCards.forEach((card, idx) => {
      const nextCard = stackCards[idx + 1];
      if (!nextCard) return;
      gsap.to(card, {
        scale: 0.96,
        ease: "none",
        scrollTrigger: {
          trigger: nextCard,
          start: "top 82%",
          end: "top 18%",
          scrub: true,
        },
      });
    });
  }

  /* 3D Tilt & Specular Sheen on Luxury Certificate */
  const cert3dVisual = document.getElementById("cert3dVisual");
  if (cert3dVisual && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    cert3dVisual.addEventListener("mousemove", (e) => {
      const rect = cert3dVisual.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 12;
      const rotX = (0.5 - py) * 10;
      cert3dVisual.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      cert3dVisual.style.setProperty("--mx", `${px * 100}%`);
      cert3dVisual.style.setProperty("--my", `${py * 100}%`);
    });
    cert3dVisual.addEventListener("mouseleave", () => {
      cert3dVisual.style.transform = "";
    });
  }

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - rect.left - rect.width / 2) * 0.14;
        const dy = (e.clientY - rect.top - rect.height / 2) * 0.16;
        btn.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });
  }
});
