
// ---- preloader ----
(function(){
  const preloader = document.getElementById('preloader');
  const fill = document.getElementById('preloaderFill');
  const MIN_DURATION = 4000;
  const start = Date.now();

  requestAnimationFrame(()=>{ fill.style.width = '100%'; });

  function finish(){
    const elapsed = Date.now() - start;
    const wait = Math.max(MIN_DURATION - elapsed, 0);
    setTimeout(()=>{
      preloader.classList.add('done');
      document.body.classList.add('loaded');
    }, wait);
  }

  if(document.readyState === 'complete'){
    finish();
  } else {
    window.addEventListener('load', finish);
    setTimeout(finish, 5500); // safety fallback so a slow asset never traps the visitor
  }
})();

// ---- reveal on scroll ----
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold:0.15 });
revealEls.forEach(el=>io.observe(el));

// ---- flavor section background: tints toward the can currently in view ----
const flavorCards = document.querySelectorAll('.flavor-card[data-flavor]');
const flavorLayers = document.querySelectorAll('.flavor-bg-layer');
if(flavorCards.length && flavorLayers.length){
  const flavorObserver = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const name = entry.target.dataset.flavor;
        flavorLayers.forEach(layer=>{
          layer.classList.toggle('active', layer.dataset.flavor === name);
        });
      }
    });
  }, { root:null, rootMargin:'-35% 0px -35% 0px', threshold:0 });
  flavorCards.forEach(card=>flavorObserver.observe(card));
}

// ---- interactive spotlight that follows the cursor (projeto + origin sections) ----
document.querySelectorAll('.spotlight').forEach(spot=>{
  const section = spot.closest('section');
  if(!section || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  section.addEventListener('mouseenter', ()=> spot.classList.add('active'));
  section.addEventListener('mouseleave', ()=> spot.classList.remove('active'));
  section.addEventListener('mousemove', (e)=>{
    const rect = section.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    spot.style.setProperty('--sx', px + '%');
    spot.style.setProperty('--sy', py + '%');
  });
});

// ---- tappable highlighted keywords (mobile-friendly tooltip toggle) ----
document.querySelectorAll('.hot').forEach(hot=>{
  hot.addEventListener('click', (e)=>{
    e.stopPropagation();
    const wasOpen = hot.classList.contains('open');
    document.querySelectorAll('.hot.open').forEach(h=> h.classList.remove('open'));
    if(!wasOpen) hot.classList.add('open');
  });
});
document.addEventListener('click', ()=>{
  document.querySelectorAll('.hot.open').forEach(h=> h.classList.remove('open'));
});

// ---- light, cheap parallax for the hero background wordmark ----
const hero = document.querySelector('.hero-cover');
const heroWord = document.querySelector('.hero-word-parallax');

let parallaxTicking = false;
function updateParallax(){
  const scrollY = window.scrollY;
  if(heroWord){
    heroWord.style.transform = `translate(-50%, calc(-50% + ${scrollY * 0.08}px))`;
  }
  parallaxTicking = false;
}
window.addEventListener('scroll', ()=>{
  if(!parallaxTicking){ requestAnimationFrame(updateParallax); parallaxTicking = true; }
}, { passive:true });
updateParallax();

// ---- "Sensation" wordmark: interactive 3D tilt that follows the mouse ----
const heroWordWrap = document.getElementById('heroWordWrap');
if(hero && heroWordWrap && window.matchMedia('(hover:hover) and (pointer:fine)').matches){
  let wx = 0, wy = 0, wordTicking = false;

  function applyWordTilt(){
    heroWordWrap.style.transform = `rotateY(${wx}deg) rotateX(${wy}deg)`;
    wordTicking = false;
  }

  hero.addEventListener('mousemove', (e)=>{
    const rect = hero.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    wx = px * 18;   // playful but still elegant range
    wy = -py * 13;
    if(!wordTicking){ requestAnimationFrame(applyWordTilt); wordTicking = true; }
  });

  hero.addEventListener('mouseleave', ()=>{
    wx = 0; wy = 0;
    requestAnimationFrame(applyWordTilt);
  });
}

// ---- header: hide on scroll down, reveal on scroll up ----
const siteHeader = document.getElementById('siteHeader');
let lastScrollY = window.scrollY;
let headerTicking = false;
function updateHeader(){
  const scrollY = window.scrollY;
  if(scrollY > lastScrollY && scrollY > 120){
    siteHeader.classList.add('header-hidden');
  } else {
    siteHeader.classList.remove('header-hidden');
  }
  lastScrollY = scrollY;
  headerTicking = false;
}
window.addEventListener('scroll', ()=>{
  if(!headerTicking){ requestAnimationFrame(updateHeader); headerTicking = true; }
}, { passive:true });

// ---- mobile menu ----
const burgerBtn = document.getElementById('burgerBtn');
const mobileNav = document.getElementById('mobileNav');
function closeMobileNav(){
  burgerBtn.classList.remove('open');
  burgerBtn.setAttribute('aria-expanded', 'false');
  mobileNav.classList.remove('open');
  document.body.style.overflow = '';
}
if(burgerBtn && mobileNav){
  burgerBtn.addEventListener('click', ()=>{
    const isOpen = mobileNav.classList.toggle('open');
    burgerBtn.classList.toggle('open', isOpen);
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });
  mobileNav.querySelectorAll('a').forEach(a=> a.addEventListener('click', closeMobileNav));
  window.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') closeMobileNav(); });
}