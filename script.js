/* =========================================================
   Sensation — interações
   ========================================================= */
(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- tela de abertura curta ----------
     Some assim que a página carrega (no mínimo 0,7 s para a animação
     não piscar, no máximo 2,5 s). Na segunda visita da sessão é pulada. */
  const preloader = $("#preloader");
  const fill = $("#preloaderFill");
  let seen = false;
  try {
    seen = sessionStorage.getItem("sensation:intro") === "1";
  } catch (_) {}

  function revealPage() {
    if (body.classList.contains("loaded")) return;
    preloader && preloader.classList.add("done");
    body.classList.add("loaded");
    try {
      sessionStorage.setItem("sensation:intro", "1");
    } catch (_) {}
  }

  if (!preloader || seen || reduceMotion.matches) {
    revealPage();
  } else {
    const start = performance.now();
    requestAnimationFrame(() => {
      if (fill) fill.style.width = "100%";
    });
    const finish = () => {
      const wait = Math.max(700 - (performance.now() - start), 0);
      setTimeout(revealPage, wait);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });
    setTimeout(revealPage, 2500);
  }

  /* ---------- entrada dos elementos ao rolar ---------- */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- fundo ambiente que muda de cor com a rolagem ----------
     Cada seção diz suas três cores em data-ambient. A cor do fundo é a
     mistura entre a seção no centro da tela e a próxima. */
  const ambient = $("#ambient");
  const hexToRgb = (hex) => {
    const n = parseInt(hex.trim().slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const stops = $$("[data-ambient]").map((el) => ({
    el,
    colors: el.dataset.ambient.split(",").map(hexToRgb),
  }));
  // seções aninhadas (sabores dentro de #sensacoes) têm prioridade
  const isNested = (s) => stops.some((o) => o !== s && s.el.contains(o.el));
  const current = stops.length ? stops[0].colors.map((c) => c.slice()) : [];
  let target = current.map((c) => c.slice());
  let ambientRaf = 0;

  function pickTarget() {
    const mid = window.innerHeight / 2;
    let active = null;
    let next = null;
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const r = s.el.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) {
        if (!active || !isNested(s)) {
          active = { s, r };
          next = stops[i + 1] || null;
        }
      }
    }
    if (!active) return;
    const { s, r } = active;
    const zone = Math.min(r.height * 0.4, window.innerHeight * 0.6);
    let t = 0;
    if (next) t = Math.min(Math.max((mid - (r.bottom - zone)) / zone, 0), 1);
    target = s.colors.map((c, i) =>
      c.map((v, k) => v + ((next ? next.colors[i][k] : v) - v) * t)
    );
  }

  function stepAmbient() {
    let moving = false;
    current.forEach((c, i) => {
      for (let k = 0; k < 3; k++) {
        const diff = target[i][k] - c[k];
        if (Math.abs(diff) > 0.5) {
          c[k] += diff * 0.08;
          moving = true;
        } else c[k] = target[i][k];
      }
      ambient.style.setProperty(`--a${i + 1}`, c.map(Math.round).join(","));
    });
    ambientRaf = moving ? requestAnimationFrame(stepAmbient) : 0;
  }

  function updateAmbient() {
    if (!ambient || !stops.length) return;
    pickTarget();
    if (!ambientRaf) ambientRaf = requestAnimationFrame(stepAmbient);
  }

  /* ---------- cabeçalho: fundo ao rolar, some ao descer ---------- */
  const header = $("#siteHeader");
  let lastY = window.scrollY;

  function updateHeader() {
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 24);
    const menuOpen = body.classList.contains("menu-open");
    const hide = y > lastY && y > 160 && !menuOpen && !header.contains(document.activeElement);
    header.classList.toggle("header-hidden", hide);
    body.classList.toggle("header-shown", !hide);
    lastY = y;
  }

  /* ---------- parallax: logo do hero, latas e vitrine ---------- */
  const heroWord = $("#heroWordParallax");
  const cans = $$(".flavor-can");
  const showcaseImg = $(".showcase-frame img");

  function updateParallax() {
    if (reduceMotion.matches) return;
    const vh = window.innerHeight;
    const y = window.scrollY;
    if (heroWord && y < vh * 1.2) {
      heroWord.style.transform = `translateY(${y * 0.18}px)`;
      heroWord.style.opacity = String(Math.max(1 - y / (vh * 0.9), 0));
    }
    cans.forEach((can) => {
      const r = can.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1
      can.style.setProperty("--py", `${(p * -40).toFixed(1)}px`);
      can.style.setProperty("--pr", `${(p * 6).toFixed(2)}deg`);
    });
    if (showcaseImg) {
      const r = showcaseImg.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const p = 1 - Math.min(Math.max((r.top + r.height) / (vh + r.height), 0), 1);
        showcaseImg.style.setProperty("--zoom", (1.12 - p * 0.12).toFixed(3));
      }
    }
  }

  /* um único ouvinte de rolagem, limitado a um quadro por vez */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateHeader();
      updateParallax();
      updateAmbient();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* ---------- logo do hero inclina com o mouse ---------- */
  const hero = $(".hero");
  const heroWordWrap = $("#heroWordWrap");
  if (hero && heroWordWrap && finePointer.matches && !reduceMotion.matches) {
    let wx = 0;
    let wy = 0;
    let raf = 0;
    const apply = () => {
      heroWordWrap.style.transform = `rotateY(${wx}deg) rotateX(${wy}deg)`;
      raf = 0;
    };
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      wx = ((e.clientX - r.left) / r.width - 0.5) * 18;
      wy = -((e.clientY - r.top) / r.height - 0.5) * 13;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    hero.addEventListener("mouseleave", () => {
      wx = 0;
      wy = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  }

  /* ---------- palavras destacadas com explicação ---------- */
  const hots = $$(".hot");
  function placeTip(hot) {
    const tip = $(".tip", hot);
    if (!tip) return;
    tip.style.setProperty("--shift", "0px");
    const r = tip.getBoundingClientRect();
    const margin = 12;
    let shift = 0;
    if (r.left < margin) shift = margin - r.left;
    else if (r.right > window.innerWidth - margin) shift = window.innerWidth - margin - r.right;
    tip.style.setProperty("--shift", `${shift}px`);
  }
  function closeHots(except) {
    hots.forEach((h) => {
      if (h !== except) h.setAttribute("aria-expanded", "false");
    });
  }
  hots.forEach((hot) => {
    hot.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = hot.getAttribute("aria-expanded") === "true";
      closeHots(hot);
      hot.setAttribute("aria-expanded", String(!open));
      if (!open) placeTip(hot);
    });
    hot.addEventListener("mouseenter", () => placeTip(hot));
    hot.addEventListener("focus", () => placeTip(hot));
    hot.addEventListener("blur", () => hot.setAttribute("aria-expanded", "false"));
  });
  document.addEventListener("click", () => closeHots());

  /* ---------- seção ativa: menu e seletor de sabores ---------- */
  const navLinks = $$("nav.links a");
  const tabLinks = $$(".flavor-tabs a");
  const flavors = $$(".flavor");
  if ("IntersectionObserver" in window) {
    const sectionIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = e.target.id;
          navLinks.forEach((a) => a.setAttribute("aria-current", String(a.hash === `#${id}`)));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    navLinks.forEach((a) => {
      const s = document.getElementById(a.hash.slice(1));
      if (s) sectionIO.observe(s);
    });
    // no topo da página nenhum item do menu fica marcado
    const heroSection = $("#top");
    if (heroSection) sectionIO.observe(heroSection);

    const flavorIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          e.target.classList.toggle("is-active", e.isIntersecting);
          if (!e.isIntersecting) return;
          tabLinks.forEach((a) => a.setAttribute("aria-current", String(a.hash === `#${e.target.id}`)));
        });
      },
      { rootMargin: "-40% 0px -40% 0px" }
    );
    flavors.forEach((f) => flavorIO.observe(f));
  }

  /* ---------- quiz: qual lata combina com o seu momento ---------- */
  const PICKS = {
    pluma: {
      name: "Pluma",
      feel: "Tranquilidade sem sono",
      text: "Camomila e maracujá para desacelerar sem perder a presença.",
      color: "var(--pluma)",
      rgb: "#e8b23a",
      img: "assets/img/lata-pluma.webp",
      w: 347,
      h: 623,
    },
    euforia: {
      name: "Euforia",
      feel: "Alegria e energia natural suave",
      text: "Gengibre e frutas vermelhas para um empurrão de bom humor, sem pico nem queda.",
      color: "var(--euforia)",
      rgb: "#ef5c87",
      img: "assets/img/lata-euforia.webp",
      w: 272,
      h: 597,
    },
    destino: {
      name: "Destino",
      feel: "Clareza mental e bom fluxo",
      text: "Cúrcuma, alecrim e limão para os dias que pedem cabeça limpa.",
      color: "var(--destino)",
      textColor: "var(--destino-text)",
      rgb: "#d93b2b",
      img: "assets/img/lata-destino.webp",
      w: 271,
      h: 627,
    },
    harmonia: {
      name: "Harmonia",
      feel: "Bem-estar completo",
      text: "Frutas vermelhas silvestres para corpo e mente na mesma sintonia.",
      color: "var(--harmonia)",
      rgb: "#c9e6c6",
      img: "assets/img/lata-harmonia.webp",
      w: 270,
      h: 669,
    },
  };
  const quizCard = $(".quiz-card");
  const quizResult = $("#quizResult");
  const quizStop = stops.find((s) => s.el.id === "escolha");
  const quizStopDefault = quizStop ? quizStop.colors.map((c) => c.slice()) : null;
  $$(".quiz-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.pick;
      const pick = PICKS[key];
      if (!pick) return;
      $$(".quiz-opt").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      quizCard.style.setProperty("--c", pick.color);
      quizResult.innerHTML = `
        <div class="quiz-pick" style="--c:${pick.color};--c-text:${pick.textColor || pick.color}">
          <img src="${pick.img}" width="${pick.w}" height="${pick.h}" alt="Lata Sensation ${pick.name}" />
          <div>
            <small>Sua sensação é</small>
            <strong>${pick.name}</strong>
            <p class="feel">${pick.feel}</p>
            <p>${pick.text}</p>
            <a class="text-link" href="#sabor-${key}">Ver detalhes da ${pick.name} <span aria-hidden="true">→</span></a>
          </div>
        </div>`;
      // no celular o resultado fica abaixo das opções: traz para a tela
      const r = quizResult.getBoundingClientRect();
      if (r.bottom > window.innerHeight) {
        quizResult.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "nearest" });
      }
      // o fundo da página acompanha a escolha
      if (quizStop) {
        const c = hexToRgb(pick.rgb);
        quizStop.colors = [c, quizStopDefault[1], c.map((v) => v * 0.5)];
        updateAmbient();
      }
    });
  });

  /* ---------- menu do celular ---------- */
  const burger = $("#burgerBtn");
  const mobileNav = $("#mobileNav");
  function setMenu(open) {
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    mobileNav.classList.toggle("open", open);
    body.classList.toggle("menu-open", open);
    body.style.overflow = open ? "hidden" : "";
  }
  if (burger && mobileNav) {
    burger.addEventListener("click", () => {
      const open = !mobileNav.classList.contains("open");
      setMenu(open);
      if (open) {
        const first = $("a", mobileNav);
        // espera o menu ficar visível para poder receber o foco
        setTimeout(() => first && first.focus(), 60);
      }
    });
    $$("a", mobileNav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    window.addEventListener("keydown", (e) => {
      const open = mobileNav.classList.contains("open");
      if (e.key === "Escape") {
        if (open) {
          setMenu(false);
          burger.focus();
        }
        closeHots();
      }
      // mantém o foco dentro do menu aberto (botão + links)
      if (e.key === "Tab" && open) {
        const items = [burger, ...$$("a", mobileNav)];
        const i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          items[items.length - 1].focus();
        } else if (!e.shiftKey && i === items.length - 1) {
          e.preventDefault();
          items[0].focus();
        } else if (i === -1) {
          e.preventDefault();
          items[0].focus();
        }
      }
    });
    // se a tela crescer com o menu aberto, fecha
    window.matchMedia("(min-width: 901px)").addEventListener("change", (m) => {
      if (m.matches) setMenu(false);
    });
  }

  /* ---------- botão para pausar a faixa animada ---------- */
  const marqueeWrap = $("#marqueeWrap");
  const marqueeToggle = $("#marqueeToggle");
  if (marqueeWrap && marqueeToggle) {
    marqueeToggle.addEventListener("click", () => {
      const paused = marqueeWrap.classList.toggle("paused");
      marqueeToggle.setAttribute("aria-pressed", String(paused));
      marqueeToggle.setAttribute("aria-label", paused ? "Continuar a faixa animada" : "Pausar a faixa animada");
    });
  }

  root.classList.add("ready");
})();
