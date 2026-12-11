// Meal Finder - search TheMealDB and show a limited number of results
'use strict';

const API_URL = 'https://www.themealdb.com/api/json/v1/1/search.php?s=';

const $ = (id) => document.getElementById(id);
const form = $('search-form');
const searchInput = $('search-text');
const countInput = $('result-count');
const resultsEl = $('results');
const resultsSection = $('results-section');
const showAllBtn = $('show-all');
const formError = $('form-error');
const summaryEl = $('summary');

let allMeals = [];   // every meal returned by the API for the last search
let shownCount = 0;  // how many of them are currently visible
let lastTerm = '';

// ---------- API ----------
async function fetchMeals(term) {
  const res = await fetch(API_URL + encodeURIComponent(term));
  if (!res.ok) throw new Error('Request failed with status ' + res.status);
  const data = await res.json();
  return data.meals || [];   // the API returns null when nothing matches
}

// ---------- Rendering ----------
function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function createMealCard(meal) {
  const card = document.createElement('article');
  card.className = 'meal-card anim-up group flex flex-col overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl';
  card.innerHTML = `
    <div class="relative aspect-[4/3] overflow-hidden bg-slate-100">
      <img src="${escapeHtml(meal.strMealThumb)}/preview" alt="${escapeHtml(meal.strMeal)}" title="${escapeHtml(meal.strMeal)}" loading="lazy"
           onerror="this.onerror=null;this.src='${escapeHtml(meal.strMealThumb)}'"
           class="h-full w-full object-cover transition duration-500 group-hover:scale-110">
      <span class="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-700 shadow">Meal ID: ${escapeHtml(meal.idMeal)}</span>
    </div>
    <div class="flex flex-1 flex-col p-5">
      <h3 class="font-display text-lg font-bold leading-snug">${escapeHtml(meal.strMeal)}</h3>
      <p class="mt-1 text-xs font-semibold uppercase tracking-wide text-brand-600">${escapeHtml(meal.strCategory)} &middot; ${escapeHtml(meal.strArea)}</p>
      <p class="instructions mt-3 text-sm leading-relaxed text-slate-600">${escapeHtml(meal.strInstructions)}</p>
      <button type="button" data-recipe="${escapeHtml(meal.idMeal)}" class="mt-5 self-start text-sm font-semibold text-brand-600 transition hover:translate-x-1 hover:text-brand-700">View full recipe &rarr;</button>
    </div>`;
  // once the entrance animation is over, enable the 3D tilt effect
  card.addEventListener('animationend', () => {
    card.classList.remove('anim-up');
    card.classList.add('tilt-ready');
  }, { once: true });
  return card;
}

function appendMeals(list) {
  const frag = document.createDocumentFragment();
  list.forEach((meal, i) => {
    const card = createMealCard(meal);
    card.style.animationDelay = `${Math.min(i, 12) * 70}ms`;   // staggered entrance
    frag.appendChild(card);
  });
  resultsEl.appendChild(frag);
}

// ---------- Search ----------
async function runSearch(term, limit) {
  lastTerm = term;
  resultsEl.innerHTML = '';          // erase previous results
  showAllBtn.hidden = true;
  hideSummary();
  showSkeleton(Math.min(limit, 6));
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });   // new results start at the top
  try {
    allMeals = await fetchMeals(term);
    resultsEl.innerHTML = '';
    if (allMeals.length === 0) {
      showMessage('🍽️', 'No meals found', `We couldn\u2019t find anything for \u201c${term}\u201d. Try another word.`);
      return;
    }
    shownCount = Math.min(limit, allMeals.length);
    appendMeals(allMeals.slice(0, shownCount));   // only as many as the user asked for
    showAllBtn.hidden = shownCount >= allMeals.length;
    updateSummary();
  } catch (err) {
    console.error(err);
    resultsEl.innerHTML = '';
    showMessage('⚠️', 'Something went wrong', 'Could not reach TheMealDB. Check your connection and try again.');
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = validateInputs();
  if (!input) return;
  runSearch(input.term, input.limit);
});

// ---------- SHOW ALL ----------
function showAll() {
  appendMeals(allMeals.slice(shownCount));   // render the rest of the API results
  shownCount = allMeals.length;
  showAllBtn.hidden = true;
  updateSummary();
}
showAllBtn.addEventListener('click', showAll);

// ---------- Loading skeleton ----------
function showSkeleton(count) {
  resultsEl.innerHTML = LOADER + Array.from({ length: count }, () => `
    <div class="overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-slate-100">
      <div class="skeleton aspect-[4/3]"></div>
      <div class="space-y-3 p-5">
        <div class="skeleton h-5 w-3/4 rounded"></div>
        <div class="skeleton h-3 w-1/3 rounded"></div>
        <div class="skeleton h-3 w-full rounded"></div>
        <div class="skeleton h-3 w-5/6 rounded"></div>
      </div>
    </div>`).join('');
}

// ---------- Empty / error states ----------
function showMessage(icon, title, text) {
  const box = document.createElement('div');
  box.className = (icon === '⚠️' ? 'shake ' : '') + 'anim-up col-span-full mx-auto max-w-md rounded-3xl bg-white p-10 text-center shadow-lg ring-1 ring-slate-100';
  box.innerHTML = `
    <div class="text-6xl state-icon ${icon === '⚠️' ? 'state-error' : 'state-empty'}">${icon}</div>
    <h3 class="mt-4 font-display text-xl font-bold">${escapeHtml(title)}</h3>
    <p class="mt-2 text-sm text-slate-500">${escapeHtml(text)}</p>`;
  resultsEl.replaceChildren(box);
}

// ---------- Validation ----------
function fail(message, field) {
  formError.textContent = message;
  form.classList.remove('shake');
  void form.offsetWidth;   // restart the animation
  form.classList.add('shake');
  field.focus();
  return null;
}

function validateInputs() {
  const term = searchInput.value.trim();
  const limit = Number(countInput.value);
  if (!term) return fail('Please type a meal name to search for.', searchInput);
  if (!Number.isInteger(limit) || limit < 1) {
    return fail('Please enter how many results you want to see (1 or more).', countInput);
  }
  formError.textContent = '';
  return { term, limit };
}

[searchInput, countInput].forEach((el) => el.addEventListener('input', () => { formError.textContent = ''; }));

// ---------- Result summary ----------
function updateSummary() {
  summaryEl.innerHTML = `Showing <strong class="text-brand-600">${shownCount}</strong> of <strong class="text-brand-600">${allMeals.length}</strong> meals for &ldquo;${escapeHtml(lastTerm)}&rdquo;`;
  summaryEl.hidden = false;
  animateCounts(summaryEl);
}

function hideSummary() {
  summaryEl.hidden = true;
}

// ---------- Recipe modal ----------
const modal = $('modal');
const modalBody = $('modal-body');

function getIngredients(meal) {
  const list = [];
  for (let i = 1; i <= 20; i++) {
    const name = (meal['strIngredient' + i] || '').trim();
    if (!name) continue;
    list.push(`${(meal['strMeasure' + i] || '').trim()} ${name}`.trim());
  }
  return list;
}

function openModal(meal) {
  const ingredients = getIngredients(meal).map((item, i) => `
    <li style="--i:${i}" class="ing flex items-start gap-2"><span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500"></span>${escapeHtml(item)}</li>`).join('');
  const video = meal.strYoutube
    ? `<a href="${escapeHtml(meal.strYoutube)}" target="_blank" rel="noopener" class="btn-primary inline-block rounded-full px-6 py-2.5 text-sm font-semibold text-white">&#9654; Watch on YouTube</a>`
    : '';
  modalBody.innerHTML = `
    <img src="${escapeHtml(meal.strMealThumb)}" alt="${escapeHtml(meal.strMeal)}" class="h-64 w-full object-cover sm:h-80">
    <div class="p-6 sm:p-8">
      <p class="text-xs font-bold uppercase tracking-wide text-brand-600">Meal ID ${escapeHtml(meal.idMeal)} &middot; ${escapeHtml(meal.strCategory)} &middot; ${escapeHtml(meal.strArea)}</p>
      <h2 id="modal-title" class="mt-1 font-display text-2xl font-extrabold sm:text-3xl">${escapeHtml(meal.strMeal)}</h2>
      <h3 class="mt-6 font-display font-bold">Ingredients</h3>
      <ul class="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">${ingredients}</ul>
      <h3 class="mt-6 font-display font-bold">Cooking instructions</h3>
      <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">${escapeHtml(meal.strInstructions)}</p>
      <div class="mt-6">${video}</div>
    </div>`;
  modal.classList.replace('hidden', 'flex');
  document.body.classList.add('overflow-hidden');
  $('modal-close').focus();
}

function closeModal() {
  modal.classList.replace('flex', 'hidden');
  document.body.classList.remove('overflow-hidden');
}

resultsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-recipe]');
  if (!btn) return;
  const meal = allMeals.find((m) => m.idMeal === btn.dataset.recipe);
  if (meal) openModal(meal);
});
$('modal-close').addEventListener('click', closeModal);
$('modal-backdrop').addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal.classList.contains('flex')) closeModal();
});

// ---------- Back to top ----------
const toTop = $('to-top');
window.addEventListener('scroll', () => {
  const visible = window.scrollY > 500;
  toTop.classList.toggle('opacity-0', !visible);
  toTop.classList.toggle('translate-y-4', !visible);
  toTop.classList.toggle('pointer-events-none', !visible);
}, { passive: true });
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ---------- Quick search chips ----------
document.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  searchInput.value = chip.dataset.term;
  if (!countInput.value) countInput.value = 6;
  form.requestSubmit();
});

// ---------- Custom cursor ----------
(function customCursor() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.body.classList.add('has-cursor');
  const dot = $('cursor-dot');
  const ring = $('cursor-ring');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;

  addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    const t = e.target;
    ring.classList.toggle('is-text', !!t.closest('input'));
    ring.classList.toggle('is-hover', !t.closest('input') && !!t.closest('a, button, label, .meal-card, .chip'));
  });
  // glowing trail behind the cursor
  let lastTrail = 0;
  addEventListener('mousemove', (e) => {
    const now = performance.now();
    if (now - lastTrail < 45) return;
    lastTrail = now;
    const p = document.createElement('span');
    p.className = 'cursor-trail';
    p.style.left = e.clientX + 'px';
    p.style.top = e.clientY + 'px';
    p.addEventListener('animationend', () => p.remove());
    document.body.appendChild(p);
  });
  // spark burst on click
  addEventListener('click', (e) => {
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('span');
      s.className = 'cursor-spark';
      s.style.left = e.clientX + 'px';
      s.style.top = e.clientY + 'px';
      s.style.background = i % 2 ? '#f97316' : '#e11d48';
      document.body.appendChild(s);
      const angle = (Math.PI * 2 * i) / 10;
      const dist = 28 + Math.random() * 22;
      s.animate(
        [{ transform: 'translate(0,0) scale(1)', opacity: 1 },
         { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0)`, opacity: 0 }],
        { duration: 550, easing: 'ease-out' }
      ).onfinish = () => s.remove();
    }
  });
  addEventListener('mousedown', () => ring.classList.add('is-down'));
  addEventListener('mouseup', () => ring.classList.remove('is-down'));
  document.addEventListener('mouseleave', () => document.body.classList.add('cursor-hidden'));
  document.addEventListener('mouseenter', () => document.body.classList.remove('cursor-hidden'));

  (function follow() {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(follow);
  })();
})();

// ---------- Animated hero background (floating food, reacts to the mouse) ----------
(function heroCanvas() {
  const canvas = $('hero-canvas');
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const emojis = ['🍕', '🍔', '🥗', '🍜', '🍣', '🥘', '🍰', '🌮', '🍤', '🥑', '🍋', '🍅'];
  const mouse = { x: -999, y: -999 };
  const parts = [];
  let w = 0, h = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function make(initial) {
    return {
      e: emojis[(Math.random() * emojis.length) | 0],
      x: Math.random() * w, y: initial ? Math.random() * h : h + 40,
      s: 20 + Math.random() * 30, vy: 0.25 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02,
      a: 0.25 + Math.random() * 0.35, ph: Math.random() * 6.28
    };
  }
  resize();
  for (let i = 0; i < 22; i++) parts.push(make(true));

  const hero = $('search-section');
  hero.addEventListener('mousemove', (e) => {
    const b = canvas.getBoundingClientRect();
    mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top;
  });
  hero.addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });
  addEventListener('resize', resize);

  function tick(t) {
    ctx.clearRect(0, 0, w, h);
    parts.forEach((p, i) => {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 130) { p.x += (dx / d) * (130 - d) * 0.06; p.y += (dy / d) * (130 - d) * 0.06; }  // dodge the cursor
      p.y -= p.vy;
      p.x += p.vx + Math.sin(t / 1000 + p.ph) * 0.3;
      p.r += p.vr;
      if (p.y < -50) { parts[i] = make(false); return; }
      ctx.save();
      ctx.globalAlpha = p.a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.font = `${p.s}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.e, 0, 0);
      ctx.restore();
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

// ---------- Loading state banner ----------
const LOADER = `
  <div class="col-span-full flex flex-col items-center gap-3 py-2 text-slate-600">
    <div class="flex gap-3 text-4xl" aria-hidden="true">
      <span class="hop" style="--d:0s">🍳</span><span class="hop" style="--d:.15s">🥕</span>
      <span class="hop" style="--d:.3s">🧂</span><span class="hop" style="--d:.45s">🍅</span>
    </div>
    <p class="font-display font-semibold">Cooking up your results<span class="dots"></span></p>
  </div>`;

// ---------- Count-up animation for numbers ----------
function animateCounts(root) {
  root.querySelectorAll('strong').forEach((el) => {
    const target = Number(el.textContent);
    const start = performance.now();
    (function step(now) {
      const k = Math.min((now - start) / 700, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })(start);
  });
}

// ---------- 3D tilt on meal cards ----------
resultsEl.addEventListener('mousemove', (e) => {
  const card = e.target.closest('.tilt-ready');
  if (!card) return;
  const b = card.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width - 0.5;
  const y = (e.clientY - b.top) / b.height - 0.5;
  card.style.setProperty('--ry', `${x * 10}deg`);
  card.style.setProperty('--rx', `${-y * 10}deg`);
  card.style.setProperty('--ty', '-6px');
  card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
  card.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
});
resultsEl.addEventListener('mouseout', (e) => {
  const card = e.target.closest('.tilt-ready');
  if (!card || card.contains(e.relatedTarget)) return;
  ['--rx', '--ry', '--ty'].forEach((v) => card.style.removeProperty(v));
});

// ---------- Scroll progress bar ----------
const progressBar = $('progress');
addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
}, { passive: true });

// ---------- Button ripple ----------
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-primary');
  if (!btn) return;
  const b = btn.getBoundingClientRect();
  const size = Math.max(b.width, b.height);
  const r = document.createElement('span');
  r.className = 'ripple';
  r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - b.left - size / 2}px;top:${e.clientY - b.top - size / 2}px`;
  btn.appendChild(r);
  r.addEventListener('animationend', () => r.remove());
});

// ---------- Offer countdown (ends at midnight, then restarts) ----------
function pad(n) { return String(n).padStart(2, '0'); }
function getTimeLeft() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const s = Math.floor((end - now) / 1000);
  return { h: pad(Math.floor(s / 3600)), m: pad(Math.floor((s % 3600) / 60)), s: pad(s % 60) };
}
function tickCountdown() {
  const t = getTimeLeft();
  document.querySelectorAll('[data-countdown]').forEach((el) => { el.textContent = `${t.h}:${t.m}:${t.s}`; });
  document.querySelectorAll('[data-cd]').forEach((el) => { el.textContent = t[el.dataset.cd]; });
}
tickCountdown();
setInterval(tickCountdown, 1000);

$('offer-close').addEventListener('click', () => $('offer-bar').classList.add('is-closed'));

// ---------- Toast + copy coupon ----------
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('toast-out'), 2600);
  toast.addEventListener('animationend', (e) => { if (e.animationName === 'toastOut') toast.remove(); });
}

$('copy-coupon').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('FOODIE20');
    showToast('🎉 Coupon FOODIE20 copied!');
  } catch {
    showToast('Your coupon code is FOODIE20');
  }
});

// ---------- Newsletter form ----------
$('newsletter').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('newsletter-email');
  const msg = $('newsletter-msg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    msg.textContent = 'Please enter a valid email address.';
    $('newsletter').classList.remove('shake');
    void $('newsletter').offsetWidth;
    $('newsletter').classList.add('shake');
    return;
  }
  msg.textContent = '';
  email.value = '';
  showToast('🎁 Thanks for joining! Use code FOODIE20 for 20% off.');
});
