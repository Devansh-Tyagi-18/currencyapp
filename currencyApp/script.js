let exchangeRates = {};
let isLoading = false;

// Use exchangerate-api.com with the provided API key
const API_BASE = 'https://v6.exchangerate-api.com/v6/7ee659f2c7e93ebd0e7a70f9/latest/';

// Dummy API data (fallback if the real API fails)
const dummyRates = {
    USD: { USD: 1, EUR: 0.85, GBP: 0.74, JPY: 147.22, AUD: 1.52, CAD: 1.37, CHF: 0.80, CNY: 7.17, INR: 85.85, KRW: 1375.60 },
    EUR: { USD: 1.18, EUR: 1, GBP: 0.87, JPY: 173.52, AUD: 1.79, CAD: 1.61, CHF: 0.94, CNY: 8.46, INR: 101.29, KRW: 1620.71 },
    // Add more base currencies if needed
};

const popularPairs = [
    { from: 'USD', to: 'EUR' },
    { from: 'USD', to: 'GBP' },
    { from: 'EUR', to: 'GBP' },
    { from: 'USD', to: 'JPY' }
];

const currencySymbols = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'JPY': '¥',
    'AUD': 'A$',
    'CAD': 'C$',
    'CHF': 'Fr',
    'CNY': '¥',
    'INR': '₹',
    'KRW': '₩'
};

const amountInput = document.getElementById('amount');
const fromCurrencySelect = document.getElementById('fromCurrency');
const toCurrencySelect = document.getElementById('toCurrency');
const resultAmount = document.getElementById('resultAmount');
const exchangeRateDisplay = document.getElementById('exchangeRate');
const lastUpdatedDisplay = document.getElementById('lastUpdated');
const swapBtn = document.getElementById('swapBtn');
const refreshBtn = document.getElementById('refreshBtn');
const popularPairsContainer = document.getElementById('popularPairs');
const toast = document.getElementById('toast');

document.addEventListener('DOMContentLoaded', function() {
    console.log('Currency converter loaded!');
    if (loadRatesFromStorage()) {
        calculateConversion();
        updatePopularPairs();
    } else {
        loadExchangeRates();
    }
    setupEventListeners();
});

function setupEventListeners() {
    amountInput.addEventListener('input', calculateConversion);
    fromCurrencySelect.addEventListener('change', function() {
        loadExchangeRates();
    });
    toCurrencySelect.addEventListener('change', calculateConversion);
    swapBtn.addEventListener('click', swapCurrencies);
    refreshBtn.addEventListener('click', function() {
        loadExchangeRates();
    });
}

async function loadExchangeRates() {
    if (isLoading) return; // Prevent multiple requests
    
    isLoading = true;
    refreshBtn.classList.add('loading');
    refreshBtn.disabled = true;
    
    const baseCurrency = fromCurrencySelect.value;
    
    try {
        console.log(`Fetching rates for ${baseCurrency}...`);
        let response;
        try {
            response = await fetch(`${API_BASE}${baseCurrency}`);
            if (!response.ok) throw new Error('API request failed');
            const data = await response.json();
            if (data.result !== 'success') throw new Error('API response unsuccessful');
            exchangeRates = data.conversion_rates;
            // Update the last updated time
            const lastUpdate = new Date(data.time_last_update_utc).toLocaleDateString();
            lastUpdatedDisplay.textContent = `Last updated: ${lastUpdate}`;
            saveRatesToStorage();
        } catch (apiError) {
            console.warn('API fetch failed, using dummy data:', apiError);
            exchangeRates = dummyRates[baseCurrency] || dummyRates['USD'];
            lastUpdatedDisplay.textContent = `Last updated: ${new Date().toLocaleDateString()} (Using fallback data)`;
        }
        
        calculateConversion();
        updatePopularPairs();
        showToast('Exchange rates updated successfully!', 'success');
        
    } catch (error) {
        console.error('Error loading exchange rates:', error);
        showToast('Failed to load exchange rates. Using cached data.', 'error');
    } finally {
        isLoading = false;
        refreshBtn.classList.remove('loading');
        refreshBtn.disabled = false;
    }
}

function calculateConversion() {
    const amount = parseFloat(amountInput.value) || 0;
    const fromCurrency = fromCurrencySelect.value;
    const toCurrency = toCurrencySelect.value;
    
    if (!exchangeRates || !exchangeRates[toCurrency]) {
        resultAmount.textContent = '0.00';
        exchangeRateDisplay.textContent = 'Loading...';
        return;
    }
    
    const rate = exchangeRates[toCurrency];
    const convertedAmount = amount * rate;
    
    const fromSymbol = currencySymbols[fromCurrency] || fromCurrency;
    const toSymbol = currencySymbols[toCurrency] || toCurrency;
    
    resultAmount.textContent = `${toSymbol}${convertedAmount.toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    })}`;
    
    exchangeRateDisplay.textContent = `1 ${fromCurrency} = ${rate.toFixed(4)} ${toCurrency}`;
}

function swapCurrencies() {
    const fromValue = fromCurrencySelect.value;
    const toValue = toCurrencySelect.value;
    
    fromCurrencySelect.value = toValue;
    toCurrencySelect.value = fromValue;
    
    loadExchangeRates();
}

function updatePopularPairs() {
    if (!exchangeRates) return;
    
    popularPairsContainer.innerHTML = '';
    
    popularPairs.forEach(pair => {
        const rate = pair.from === fromCurrencySelect.value ? 
            exchangeRates[pair.to] : 
            (exchangeRates[pair.from] ? 1 / exchangeRates[pair.from] : 0);
        
        if (rate === 0) return; 
        
        const pairCard = document.createElement('div');
        pairCard.className = 'pair-card';
        pairCard.innerHTML = `
            <div class="pair-name">${pair.from}/${pair.to}</div>
            <div class="pair-rate">${rate.toFixed(4)}</div>
            <div class="pair-label">1 ${pair.from} = ${rate.toFixed(4)} ${pair.to}</div>
        `;
        
        pairCard.addEventListener('click', function() {
            fromCurrencySelect.value = pair.from;
            toCurrencySelect.value = pair.to;
            loadExchangeRates();
            showToast(`Switched to ${pair.from} → ${pair.to}`, 'success');
        });
        
        popularPairsContainer.appendChild(pairCard);
    });
}

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function formatCurrency(amount, currency) {
    const symbol = currencySymbols[currency] || currency;
    return `${symbol}${amount.toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    })}`;
}

function isDataFresh() {
    const lastUpdate = localStorage.getItem('lastRateUpdate');
    if (!lastUpdate) return false;
    
    const now = new Date().getTime();
    const updateTime = parseInt(lastUpdate);
    const oneHour = 60 * 60 * 1000; 
    
    return (now - updateTime) < oneHour;
}

function saveRatesToStorage() {
    if (exchangeRates) {
        localStorage.setItem('exchangeRates', JSON.stringify(exchangeRates));
        localStorage.setItem('lastRateUpdate', new Date().getTime().toString());
    }
}

function loadRatesFromStorage() {
    const savedRates = localStorage.getItem('exchangeRates');
    if (savedRates && isDataFresh()) {
        exchangeRates = JSON.parse(savedRates);
        lastUpdatedDisplay.textContent = `Last updated: ${new Date(parseInt(localStorage.getItem('lastRateUpdate'))).toLocaleDateString()} (Cached)`;
        return true;
    }
    return false;
}