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

let allMeals = [];   // every meal returned by the API for the last search
let shownCount = 0;  // how many of them are currently visible
let lastTerm = '';
//@js
