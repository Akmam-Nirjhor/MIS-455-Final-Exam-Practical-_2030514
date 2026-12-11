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
      <img src="${escapeHtml(meal.strMealThumb)}" alt="${escapeHtml(meal.strMeal)}" title="${escapeHtml(meal.strMeal)}"
           class="h-full w-full object-cover transition duration-500 group-hover:scale-110">
      <span class="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-700 shadow">Meal ID: ${escapeHtml(meal.idMeal)}</span>
    </div>
    <div class="flex flex-1 flex-col p-5">
      <h3 class="font-display text-lg font-bold leading-snug">${escapeHtml(meal.strMeal)}</h3>
      <p class="mt-1 text-xs font-semibold uppercase tracking-wide text-brand-600">${escapeHtml(meal.strCategory)} &middot; ${escapeHtml(meal.strArea)}</p>
      <p class="instructions mt-3 text-sm leading-relaxed text-slate-600">${escapeHtml(meal.strInstructions)}</p>
    </div>`;
  return card;
}

function appendMeals(list) {
  const frag = document.createDocumentFragment();
  list.forEach((meal) => frag.appendChild(createMealCard(meal)));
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
  resultsEl.innerHTML = Array.from({ length: count }, () => `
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
  box.className = 'anim-up col-span-full mx-auto max-w-md rounded-3xl bg-white p-10 text-center shadow-lg ring-1 ring-slate-100';
  box.innerHTML = `
    <div class="text-5xl">${icon}</div>
    <h3 class="mt-4 font-display text-xl font-bold">${escapeHtml(title)}</h3>
    <p class="mt-2 text-sm text-slate-500">${escapeHtml(text)}</p>`;
  resultsEl.replaceChildren(box);
}

// ---------- Validation ----------
function fail(message, field) {
  formError.textContent = message;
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
}

function hideSummary() {
  summaryEl.hidden = true;
}
//@js
