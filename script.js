const baseCurrency = document.getElementById('baseCurrency');
const targetCurrency = document.getElementById('targetCurrency');
const amount = document.getElementById('amount');
const result = document.getElementById('result');
const ratesList = document.getElementById('ratesList');
const exportBtn = document.getElementById('exportBtn');
const countrySearch = document.getElementById('countrySearch');
const searchCountryBtn = document.getElementById('searchCountryBtn');
const countryResult = document.getElementById('countryResult');
const themeToggle = document.getElementById('themeToggle');

let rates = {}; // { usd: 0.012, eur: ... }
let allCountries = []; // База стран

// 1. Загрузка справочника стран
async function loadCountriesData() {
  try {
    const res = await fetch("https://cdn.jsdelivr.net/gh/mledoze/countries@master/countries.json");
    if (res.ok) allCountries = await res.json();
  } catch (err) { console.warn("Справочник стран не загружен"); }
}

// 2. Загрузка курсов (open.er-api.com)
async function loadRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/KGS');
    if (!res.ok) throw new Error();
    const data = await res.json();
    
    // Приводим ключи к нижнему регистру
    rates = {};
    for (const [key, val] of Object.entries(data.rates)) {
      rates[key.toLowerCase()] = val;
    }
    
    renderRates();
    convert();
  } catch (e) {
    ratesList.innerHTML = '<p>Ошибка загрузки курсов</p>';
  }
}

function renderRates() {
  const targets = ['usd', 'eur', 'kzt', 'rub', 'cny', 'jpy'];
  ratesList.innerHTML = '';
  targets.forEach(code => {
    const rate = rates[code];
    if (!rate) return;
    const price = (1 / rate).toFixed(2);
    const item = document.createElement('div');
    item.className = 'rate-item';
    item.innerHTML = `<div class="code">${code.toUpperCase()}</div><div class="price">${price} KGS</div>`;
    ratesList.appendChild(item);
  });
}

// 3. Конвертер
function convert() {
  const from = baseCurrency.value;
  const to = targetCurrency.value;
  const amt = parseFloat(amount.value) || 0;
  let rateFrom = 1, rateTo = 1;
  if (from !== 'KGS') rateFrom = rates[from.toLowerCase()] || 1;
  if (to !== 'KGS') rateTo = rates[to.toLowerCase()] || 1;
  const inKgs = amt / rateFrom;
  const final = inKgs * rateTo;
  result.value = final.toFixed(2);
}

baseCurrency.addEventListener('change', convert);
targetCurrency.addEventListener('change', convert);
amount.addEventListener('input', convert);

// 4. Экспорт CSV
exportBtn.addEventListener('click', () => {
  let csv = 'Currency,Rate to KGS\n';
  for (const [code, rate] of Object.entries(rates)) {
    if (['usd','eur','kzt','rub','cny','jpy'].includes(code)) {
      csv += `${code.toUpperCase()},${(1/rate).toFixed(2)}\n`;
    }
  }
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'radar_rates.csv';
  a.click();
});

// 5. Поиск страны (через локальный JSON)
searchCountryBtn.addEventListener('click', () => {
  const query = countrySearch.value.trim().toLowerCase();
  if (!query) return;
  
  countryResult.innerHTML = 'Поиск...';
  countryResult.classList.remove('hidden');

  let foundCountry = null;

  // Поиск в локальной базе
  if (allCountries.length > 0) {
    foundCountry = allCountries.find(c => 
      (c.translations?.rus?.common && c.translations.rus.common.toLowerCase().includes(query)) ||
      (c.name.common && c.name.common.toLowerCase().includes(query))
    );
  }

  if (foundCountry) {
    const currencyCode = Object.keys(foundCountry.currencies || {})[0];
    const rate = rates[currencyCode.toLowerCase()];
    
    if (currencyCode && rate) {
      const countryName = foundCountry.translations?.rus?.common || foundCountry.name.common;
      const flagEmoji = foundCountry.cca2 ? foundCountry.cca2.toUpperCase().replace(/./g, char => String.fromCodePoint(127397 + char.charCodeAt())) : '🏳️';

      countryResult.innerHTML = `
        <h3>${flagEmoji} ${countryName}</h3>
        <p>Валюта: <strong>${currencyCode}</strong></p>
        <p style="font-size:1.2rem; color:#38bdf8;">1 ${currencyCode} = ${(1 / rate).toFixed(2)} KGS</p>
      `;
    } else {
      countryResult.innerHTML = '<p>Курс для этой валюты недоступен</p>';
    }
  } else {
    countryResult.innerHTML = '<p>Страна не найдена</p>';
  }
});

// 6. Тема
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light');
  themeToggle.innerHTML = document.body.classList.contains('light') ? '<i class="bx bx-sun"></i>' : '<i class="bx bx-moon"></i>';
});

// Инициализация
loadCountriesData();
loadRates();