// VERCEL DEMO MODE (No Backend Required)
// All data is stored in LocalStorage for portfolio showcase purposes.

// Global State
let transactions = []; 
let wallets = [];
let subscriptions = [];
let chartInstance = null;
let trendChartInstance = null;

let currentCurrency = localStorage.getItem('currency') || 'TRY';
let isDarkMode = localStorage.getItem('darkMode') === 'true';
let currentLang = localStorage.getItem('language') || 'tr';
let monthlyBudget = parseFloat(localStorage.getItem('monthlyBudget')) || 10000;
let categoryBudgets = JSON.parse(localStorage.getItem('categoryBudgets')) || { "Zorunlu İhtiyaç": 3000, "Kişisel Zevk": 1000 };
let authToken = localStorage.getItem('authToken');

const SWATCH_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#ec4899', '#64748b', '#334155'];
const categoryColors = {
    'Zorunlu İhtiyaç': '#ef4444', 'Kişisel Zevk': '#f59e0b', 'Ulaşım & Seyahat': '#3b82f6', 
    'Eğitim & Kariyer': '#8b5cf6', 'Fatura & Vergi': '#ec4899', 'Diğer': '#10b981'
};

let authAction = 'login'; 

// --- TRANSLATIONS ---
const translations = {
    tr: {
        appTitle: "FinanAssist - Kişisel Finans",
        menuDashboard: "📊 Gösterge Paneli",
        menuTransactions: "📋 Tüm İşlemler",
        menuBudget: "🎯 Bütçe Hedefleri",
        menuArchive: "📁 Geçmiş Aylar (Arşiv)",
        menuFaq: "❓ SSS",
        menuSettings: "⚙️ Ayarlar",
        monthlyBudget: "Genel Aylık Bütçe",
        budgetRemaining: "Kalan:",
        budgetExceeded: "Aşılan:",
        totalBalance: "Toplam Bakiye (Tüm Cüzdanlar)",
        income: "Gelir",
        expense: "Gider",
        savings: "Kumbaram",
        addNewTransaction: "Yeni İşlem Ekle",
        transactionName: "İşlem Adı",
        amount: "Tutar",
        type: "Tür",
        category: "Ana Kategori",
        addBtn: "Ekle",
        expenseAnalysis: "Harcama Analizi",
        recentTransactions: "Son İşlemler",
        seeAllBtn: "Tümünü Gör",
        allTransactionsTitle: "📋 Tüm İşlem Geçmişi",
        budgetTitle: "🎯 Kategori Bütçe Hedefleri",
        settingsTitle: "⚙️ Uygulama Ayarları",
        appearanceTitle: "Görünüm"
    },
    en: {
        appTitle: "FinanAssist - Personal Finance",
        menuDashboard: "📊 Dashboard",
        menuTransactions: "📋 All Transactions",
        menuBudget: "🎯 Budget Goals",
        menuArchive: "📁 Archive",
        menuFaq: "❓ FAQ",
        menuSettings: "⚙️ Settings",
        monthlyBudget: "Overall Monthly Budget",
        budgetRemaining: "Remaining:",
        budgetExceeded: "Exceeded:",
        totalBalance: "Total Balance (All Wallets)",
        income: "Income",
        expense: "Expense",
        savings: "Savings",
        addNewTransaction: "Add New Transaction",
        transactionName: "Transaction Name",
        amount: "Amount",
        type: "Type",
        category: "Main Category",
        addBtn: "Add",
        expenseAnalysis: "Expense Analysis",
        recentTransactions: "Recent Transactions",
        seeAllBtn: "See All",
        allTransactionsTitle: "📋 All Transaction History",
        budgetTitle: "🎯 Category Budget Goals",
        settingsTitle: "⚙️ Application Settings",
        appearanceTitle: "Appearance"
    }
};

function t(key) { return translations[currentLang][key] || key; }

function applyLanguage() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[currentLang][key]) el.innerHTML = translations[currentLang][key];
    });
    const langBtn = document.getElementById('lang-btn');
    if(langBtn) langBtn.innerText = currentLang === 'tr' ? '🌍 TR' : '🌍 EN';
}

function toggleLanguage() {
    currentLang = currentLang === 'tr' ? 'en' : 'tr';
    localStorage.setItem('language', currentLang);
    applyLanguage();
    if(authToken) updateAllViews();
}

function formatMoney(amount) {
    const symbol = currentCurrency === 'TRY' ? '₺' : currentCurrency === 'USD' ? '$' : '€';
    return `${symbol}${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// --- TOAST NOTIFICATIONS ---
function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = message;
    container.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// --- MOCK DB & INITIALIZATION ---
function loadMockData() {
    const w = localStorage.getItem('mock_wallets');
    const t = localStorage.getItem('mock_transactions');
    const s = localStorage.getItem('mock_subscriptions');
    
    if(!w && !t) {
        // Initialize Default Demo Data
        wallets = [
            { id: 1, name: "Nakit (Demo)", balance: 15000, type: "cash" },
            { id: 2, name: "Kredi Kartı", balance: -2500, type: "credit" }
        ];
        transactions = [
            { id: 1, wallet_id: 1, title: "Maaş", amount: 20000, type: "income", category: "Diğer", tags: "", date: new Date().toISOString() },
            { id: 2, wallet_id: 2, title: "Market Alışverişi", amount: 1500, type: "expense", category: "Zorunlu İhtiyaç", tags: "#market", date: new Date().toISOString() },
            { id: 3, wallet_id: 2, title: "Kahve", amount: 150, type: "expense", category: "Kişisel Zevk", tags: "#kahve", date: new Date().toISOString() },
            { id: 4, wallet_id: 1, title: "Kumbara Hedefi", amount: 3000, type: "kumbara", category: "Diğer", tags: "", date: new Date().toISOString() }
        ];
        subscriptions = [
            { id: 1, wallet_id: 2, title: "Netflix", amount: 250, category: "Kişisel Zevk", day_of_month: 15 }
        ];
        saveMockData();
    } else {
        wallets = JSON.parse(w || "[]");
        transactions = JSON.parse(t || "[]");
        subscriptions = JSON.parse(s || "[]");
    }
}

function saveMockData() {
    localStorage.setItem('mock_wallets', JSON.stringify(wallets));
    localStorage.setItem('mock_transactions', JSON.stringify(transactions));
    localStorage.setItem('mock_subscriptions', JSON.stringify(subscriptions));
}

// --- AUTHENTICATION ---
function checkAuth() {
    if(authToken) {
        document.getElementById('auth-modal').style.display = 'none';
        init();
    } else {
        document.getElementById('auth-modal').style.display = 'flex';
    }
}

function handleAuth(e) {
    e.preventDefault();
    const username = document.getElementById('auth-username').value;
    
    // In Mock Mode, we accept anything as login.
    authToken = `mock_token_${username}`;
    localStorage.setItem('authToken', authToken);
    document.getElementById('auth-modal').style.display = 'none';
    init();
}

function logout() {
    authToken = null;
    localStorage.removeItem('authToken');
    document.getElementById('auth-modal').style.display = 'flex';
    document.getElementById('auth-username').value = '';
    document.getElementById('auth-password').value = '';
    transactions = []; wallets = []; subscriptions = [];
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    applyLanguage();
    if (isDarkMode) document.body.classList.add('dark-mode');
    document.getElementById('dark-mode-toggle').checked = isDarkMode;
    
    setupEventListeners();
    checkAuth();
});

function setupEventListeners() {
    document.querySelectorAll('.nav-btn[data-target]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            const target = e.currentTarget.getAttribute('data-target');
            document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
            document.getElementById(`view-${target}`).classList.remove('hidden');
            
            if (target === 'dashboard') updateDashboardUI();
            if (target === 'transactions') renderAllTransactionsTable();
            if (target === 'wallets') renderWalletsView();
            if (target === 'subscriptions') renderSubscriptionsView();
            if (target === 'trends') renderTrendsView();
            if (target === 'budget') renderCategoryBudgets();
        });
    });

    const form = document.getElementById('transaction-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            addTransaction();
            form.reset();
        });
    }

    document.getElementById('table-search').addEventListener('input', renderAllTransactionsTable);
}

function init() {
    loadMockData();
    processSubscriptionsMock();
    populateWalletSelects();
    updateAllViews();
}

function processSubscriptionsMock() {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    let processed = false;
    subscriptions.forEach(sub => {
        if (sub.day_of_month <= currentDay) {
            // Check if already processed this month
            const alreadyPaid = transactions.some(t => 
                t.title === `${sub.title} (Abonelik)` && 
                new Date(t.date).getMonth() === currentMonth &&
                new Date(t.date).getFullYear() === currentYear
            );
            
            if (!alreadyPaid) {
                transactions.push({
                    id: Date.now() + Math.random(),
                    wallet_id: sub.wallet_id,
                    title: `${sub.title} (Abonelik)`,
                    amount: sub.amount,
                    type: 'expense',
                    category: sub.category,
                    tags: '',
                    date: today.toISOString()
                });
                const w = wallets.find(ww => ww.id === sub.wallet_id);
                if (w) w.balance -= sub.amount;
                processed = true;
            }
        }
    });
    
    if (processed) saveMockData();
}

function populateWalletSelects() {
    const selTx = document.getElementById('wallet_id');
    const selSub = document.getElementById('sub-wallet');
    let optionsHTML = wallets.map(w => `<option value="${w.id}">${w.name} (${formatMoney(w.balance)})</option>`).join('');
    if(selTx) selTx.innerHTML = optionsHTML;
    if(selSub) selSub.innerHTML = optionsHTML;
}

// --- DATA MUTATIONS (MOCK) ---
function addTransaction() {
    const title = document.getElementById('title').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const type = document.getElementById('type').value;
    const category = document.getElementById('category').value;
    const tags = document.getElementById('tags').value;
    const wallet_id = parseInt(document.getElementById('wallet_id').value);

    transactions.push({
        id: Date.now(),
        wallet_id, title, amount, type, category, tags,
        date: new Date().toISOString()
    });

    const w = wallets.find(ww => ww.id === wallet_id);
    if(w) {
        if(type === 'income') w.balance += amount;
        else w.balance -= amount; // expense or kumbara
    }

    saveMockData();
    populateWalletSelects();
    updateAllViews();
}

function deleteTransaction(id) {
    if(confirm("Silmek istediğinize emin misiniz?")) {
        const tx = transactions.find(t => t.id === id);
        if(tx) {
            const w = wallets.find(ww => ww.id === tx.wallet_id);
            if(w) {
                if(tx.type === 'income') w.balance -= tx.amount;
                else w.balance += tx.amount;
            }
        }
        transactions = transactions.filter(t => t.id !== id);
        saveMockData();
        populateWalletSelects();
        updateAllViews();
    }
}

function addWallet() {
    const name = document.getElementById('wallet-name').value;
    const balance = parseFloat(document.getElementById('wallet-balance').value || 0);
    const type = document.getElementById('wallet-type').value;
    
    if(!name) return alert("Cüzdan adı giriniz.");
    
    wallets.push({ id: Date.now(), name, balance, type });
    saveMockData();
    populateWalletSelects();
    
    document.getElementById('wallet-name').value = '';
    document.getElementById('wallet-balance').value = '';
    renderWalletsView();
    updateDashboardUI();
}

function deleteWallet(id) {
    if(confirm("Cüzdanı ve içindeki tüm işlemleri silmek istediğinize emin misiniz?")) {
        wallets = wallets.filter(w => w.id !== id);
        transactions = transactions.filter(t => t.wallet_id !== id);
        subscriptions = subscriptions.filter(s => s.wallet_id !== id);
        saveMockData();
        populateWalletSelects();
        updateAllViews();
    }
}

function addSubscription() {
    const title = document.getElementById('sub-title').value;
    const amount = parseFloat(document.getElementById('sub-amount').value);
    const wallet_id = parseInt(document.getElementById('sub-wallet').value);
    const category = document.getElementById('sub-category').value;
    const day = parseInt(document.getElementById('sub-day').value);
    
    if(!title || isNaN(amount) || isNaN(day) || day < 1 || day > 31) return alert("Geçerli değerler giriniz.");
    
    subscriptions.push({ id: Date.now(), wallet_id, title, amount, category, day_of_month: day });
    saveMockData();
    
    document.getElementById('sub-title').value = '';
    document.getElementById('sub-amount').value = '';
    renderSubscriptionsView();
}

function deleteSubscription(id) {
    if(confirm("Aboneliği iptal etmek istediğinize emin misiniz?")) {
        subscriptions = subscriptions.filter(s => s.id !== id);
        saveMockData();
        renderSubscriptionsView();
    }
}

// --- GAMIFICATION BADGES ---
function checkGamification() {
    const b1 = document.getElementById('badge-first');
    const b2 = document.getElementById('badge-saver');
    const b3 = document.getElementById('badge-analyst');
    
    if(!b1 || !b2 || !b3) return;

    if(transactions.length > 0) b1.classList.add('unlocked');
    else b1.classList.remove('unlocked');
    
    const totalSavings = transactions.filter(t => t.type === 'kumbara').reduce((acc, t) => acc + t.amount, 0);
    if(totalSavings >= 5000) b2.classList.add('unlocked');
    else b2.classList.remove('unlocked');
    
    const taggedCount = transactions.filter(t => t.tags && t.tags.length > 0).length;
    if(taggedCount >= 10) b3.classList.add('unlocked');
    else b3.classList.remove('unlocked');
}

// --- VIEW RENDERING ---
function updateAllViews() {
    updateDashboardUI();
    renderAllTransactionsTable();
    renderWalletsView();
    renderSubscriptionsView();
    renderCategoryBudgets();
    checkGamification();
}

function updateDashboardUI() {
    const expensesList = transactions.filter(t => t.type === 'expense');
    
    const globalBalance = wallets.reduce((acc, w) => acc + w.balance, 0);
    
    const income = transactions.filter(t => t.type === 'income').reduce((acc, item) => acc + item.amount, 0);
    const expense = expensesList.reduce((acc, item) => acc + item.amount, 0);
    const kumbara = transactions.filter(t => t.type === 'kumbara').reduce((acc, item) => acc + item.amount, 0);

    document.getElementById('total-balance').innerText = formatMoney(globalBalance);
    document.getElementById('total-income').innerText = formatMoney(income);
    document.getElementById('total-expense').innerText = formatMoney(expense);
    const savingsEl = document.getElementById('total-savings');
    if(savingsEl) savingsEl.innerText = formatMoney(kumbara);

    // Budget Progress
    const budgetProgressEl = document.getElementById('budget-progress');
    const budgetStatusEl = document.getElementById('budget-status');
    const budgetDisplayEl = document.getElementById('budget-display');
    if(budgetDisplayEl) budgetDisplayEl.innerHTML = formatMoney(monthlyBudget);

    const percent = monthlyBudget > 0 ? Math.min((expense / monthlyBudget) * 100, 100) : 100;
    if(budgetProgressEl) {
        budgetProgressEl.style.width = percent + '%';
        budgetProgressEl.style.backgroundColor = percent < 50 ? 'var(--income-color)' : (percent < 80 ? '#f59e0b' : 'var(--expense-color)');
    }
    
    if(budgetStatusEl) {
        const remaining = monthlyBudget - expense;
        budgetStatusEl.innerText = remaining >= 0 ? `${t('budgetRemaining')} ${formatMoney(remaining)}` : `${t('budgetExceeded')} ${formatMoney(Math.abs(remaining))}`;
        budgetStatusEl.style.color = remaining < 0 ? 'var(--expense-color)' : 'inherit';
    }

    // Recent Transactions
    const recentList = document.getElementById('recent-transaction-list');
    if(recentList) {
        recentList.innerHTML = '';
        const recent = [...transactions].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
        recent.forEach(t_obj => {
            const li = document.createElement('li');
            li.className = `transaction-item ${t_obj.type}`;
            const sign = t_obj.type === 'income' ? '+' : t_obj.type === 'expense' ? '-' : '📥';
            li.innerHTML = `
                <div class="item-info">
                    <span class="item-title">${t_obj.title}</span>
                    <span class="item-category">${t_obj.category}</span>
                </div>
                <div class="item-amount-action">
                    <span class="item-amount ${t_obj.type}">${sign}${formatMoney(t_obj.amount)}</span>
                </div>
            `;
            recentList.appendChild(li);
        });
    }

    renderChart(expensesList);
}

function renderChart(expensesList) {
    const ctxEl = document.getElementById('expenseChart');
    if(!ctxEl) return;
    const ctx = ctxEl.getContext('2d');
    
    const chartType = document.getElementById('chart-type-selector').value;
    
    const categoryTotals = expensesList.reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
    }, {});
    
    let labels = [];
    let data = [];
    let bgColors = [];

    if (chartType === 'all') {
        labels = Object.keys(categoryTotals);
        data = Object.values(categoryTotals);
        bgColors = labels.map(cat => categoryColors[cat] || '#94a3b8');
    } else {
        const specificExpenses = expensesList.filter(t => t.category === chartType);
        const titleTotals = specificExpenses.reduce((acc, tx) => {
            acc[tx.title] = (acc[tx.title] || 0) + tx.amount;
            return acc;
        }, {});
        labels = Object.keys(titleTotals);
        data = Object.values(titleTotals);
        bgColors = labels.map((_, i) => SWATCH_COLORS[i % SWATCH_COLORS.length]);
    }

    if (chartInstance) chartInstance.destroy();

    if (data.length === 0) {
        chartInstance = new Chart(ctx, { type: 'doughnut', data: { labels: ['Yok'], datasets: [{ data: [1], backgroundColor: ['#e2e8f0'] }] }, options: { cutout: '65%' } });
        return;
    }

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: { labels: labels, datasets: [{ data: data, backgroundColor: bgColors, borderWidth: 2, hoverOffset: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '55%', plugins: { legend: { position: 'bottom' } } }
    });
}

function renderAllTransactionsTable() {
    const tbody = document.getElementById('all-transactions-tbody');
    if(!tbody) return;
    
    const search = document.getElementById('table-search').value.toLowerCase();
    let filtered = [...transactions].sort((a,b) => new Date(b.date) - new Date(a.date));
    if(search) filtered = filtered.filter(t => t.title.toLowerCase().includes(search) || t.category.toLowerCase().includes(search));
    
    tbody.innerHTML = '';
    filtered.forEach(t_obj => {
        const w = wallets.find(ww => ww.id === t_obj.wallet_id);
        const wName = w ? w.name : '-';
        
        const date = new Date(t_obj.date).toLocaleDateString('tr-TR');
        const sign = t_obj.type === 'income' ? '+' : t_obj.type === 'expense' ? '-' : '';
        const colorClass = t_obj.type === 'income' ? 'color: var(--income-color)' : t_obj.type === 'expense' ? 'color: var(--expense-color)' : 'color: #8b5cf6';
        const typeStr = t_obj.type === 'income' ? 'Gelir' : t_obj.type === 'expense' ? 'Gider' : 'Kumbara';
        
        tbody.innerHTML += `
            <tr>
                <td>${date}</td>
                <td style="font-weight:600;">${t_obj.title}</td>
                <td>${t_obj.category}</td>
                <td>${t_obj.tags || '-'}</td>
                <td><span class="badge" style="opacity:1; filter:none; padding:0.2rem 0.4rem; font-size:0.75rem;">💳 ${wName}</span></td>
                <td>${typeStr}</td>
                <td style="text-align: right; font-weight:700; ${colorClass}">${sign}${formatMoney(t_obj.amount)}</td>
                <td style="text-align: center;">
                    <button class="icon-btn delete-btn" onclick="deleteTransaction(${t_obj.id})">🗑️</button>
                </td>
            </tr>
        `;
    });
}

function renderWalletsView() {
    const list = document.getElementById('wallets-list');
    if(!list) return;
    list.innerHTML = '';
    wallets.forEach(w => {
        list.innerHTML += `
            <div class="glass" style="padding: 1.5rem; position:relative; border-top: 4px solid ${w.type==='credit' ? '#ef4444' : '#10b981'};">
                <button class="icon-btn delete-btn" onclick="deleteWallet(${w.id})" style="position:absolute; top:10px; right:10px;">🗑️</button>
                <div style="font-size:0.8rem; text-transform:uppercase; color:var(--text-muted); margin-bottom:0.5rem;">
                    ${w.type === 'credit' ? 'Kredi Kartı' : 'Nakit/Banka'}
                </div>
                <h3 style="margin-bottom:0.5rem;">${w.name}</h3>
                <h2 style="font-size:1.8rem; margin:0;">${formatMoney(w.balance)}</h2>
            </div>
        `;
    });
}

function renderSubscriptionsView() {
    const tbody = document.getElementById('sub-tbody');
    if(!tbody) return;
    tbody.innerHTML = '';
    subscriptions.forEach(s => {
        const w = wallets.find(ww => ww.id === s.wallet_id);
        const wName = w ? w.name : '-';
        tbody.innerHTML += `
            <tr>
                <td style="font-weight:600;">${s.title}</td>
                <td>${s.category}</td>
                <td>${wName}</td>
                <td style="color:var(--expense-color); font-weight:700;">-${formatMoney(s.amount)}</td>
                <td>Her ayın ${s.day_of_month}. günü</td>
                <td><button class="icon-btn delete-btn" onclick="deleteSubscription(${s.id})">İptal Et</button></td>
            </tr>
        `;
    });
}

function renderTrendsView() {
    const tagSummary = document.getElementById('tag-summary-list');
    if(tagSummary) {
        const tagMap = {};
        transactions.filter(t => t.type === 'expense' && t.tags).forEach(t => {
            const tags = t.tags.split(',').map(tag => tag.trim());
            tags.forEach(tag => {
                if(tag.startsWith('#')) {
                    tagMap[tag] = (tagMap[tag] || 0) + t.amount;
                }
            });
        });
        
        tagSummary.innerHTML = '';
        if(Object.keys(tagMap).length === 0) {
            tagSummary.innerHTML = '<div style="color:var(--text-muted);">Henüz etiketli harcamanız yok. İşlem eklerken etiket (Örn: #kahve) kullanın.</div>';
        } else {
            Object.entries(tagMap).sort((a,b)=>b[1]-a[1]).forEach(([tag, amt]) => {
                tagSummary.innerHTML += `
                    <div style="background:var(--sidebar-hover); padding:1rem; border-radius:8px; min-width:150px;">
                        <div style="color:var(--primary-color); font-weight:700; margin-bottom:0.3rem;">${tag}</div>
                        <div style="font-size:1.2rem; font-weight:600;">${formatMoney(amt)}</div>
                    </div>
                `;
            });
        }
    }

    // Draw Line Chart
    const ctxEl = document.getElementById('trendLineChart');
    if(!ctxEl) return;
    const ctx = ctxEl.getContext('2d');
    
    if(trendChartInstance) trendChartInstance.destroy();
    
    const currentIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const currentExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);

    trendChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['5 Ay Önce', '4 Ay Önce', '3 Ay Önce', '2 Ay Önce', 'Geçen Ay', 'Bu Ay'],
            datasets: [
                {
                    label: 'Gelir',
                    data: [15000, 16000, 15500, 18000, 17500, currentIncome],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'Gider',
                    data: [12000, 14000, 13500, 16000, 15000, currentExpense],
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: { y: { beginAtZero: true } },
            plugins: { legend: { position: 'top' } }
        }
    });
}

// --- BUDGET GOALS ---
function addCategoryBudget() {
    const name = document.getElementById('budget-cat-name').value;
    const limit = parseFloat(document.getElementById('budget-cat-limit').value);
    if (!name || isNaN(limit) || limit <= 0) return alert(t('alertInvalidBudget'));
    categoryBudgets[name] = limit;
    localStorage.setItem('categoryBudgets', JSON.stringify(categoryBudgets));
    document.getElementById('budget-cat-name').value = '';
    document.getElementById('budget-cat-limit').value = '';
    renderCategoryBudgets();
}
function deleteCategoryBudget(catName) {
    delete categoryBudgets[catName];
    localStorage.setItem('categoryBudgets', JSON.stringify(categoryBudgets));
    renderCategoryBudgets();
}
function renderCategoryBudgets() {
    const container = document.getElementById('category-budgets-list');
    if (!container) return;
    container.innerHTML = '';
    const expensesList = transactions.filter(t => t.type === 'expense');
    
    Object.keys(categoryBudgets).forEach(cat => {
        const limit = categoryBudgets[cat];
        const spent = expensesList.filter(t => t.category === cat).reduce((acc, t) => acc + t.amount, 0);
        const percentage = Math.min((spent / limit) * 100, 100);
        
        let colorClass = '';
        if (percentage < 50) colorClass = 'safe';
        else if (percentage < 80) colorClass = 'warning';
        else colorClass = 'danger';

        if(percentage >= 80) {
            if(!sessionStorage.getItem(`budget_alert_${cat}`)) {
                showToast(`⚠️ DİKKAT: "${cat}" bütçenizin %${percentage.toFixed(0)}'sini harcadınız!`);
                sessionStorage.setItem(`budget_alert_${cat}`, 'true');
            }
        }

        const div = document.createElement('div');
        div.className = 'budget-card glass';
        div.innerHTML = `
            <div class="budget-card-header">
                <h3>${cat}</h3>
                <button class="icon-btn delete-btn" onclick="deleteCategoryBudget('${cat}')">🗑️</button>
            </div>
            <div style="font-size: 0.9rem; margin-bottom: 0.5rem; color: var(--text-muted);">
                Harcanan: <strong>${formatMoney(spent)}</strong> / ${formatMoney(limit)}
            </div>
            <div class="progress-bar">
                <div class="progress-fill ${colorClass}" style="width: ${percentage}%"></div>
            </div>
            <div style="text-align: right; font-size: 0.8rem; margin-top: 0.3rem; font-weight: 600;" class="${colorClass}-text">
                %${percentage.toFixed(1)} Dolu
            </div>
        `;
        container.appendChild(div);
    });
}

function toggleDarkMode(isToggleAction = false) {
    if (isToggleAction) {
        isDarkMode = document.getElementById('dark-mode-toggle').checked;
    } else {
        isDarkMode = !isDarkMode;
    }
    localStorage.setItem('darkMode', isDarkMode);
    if (isDarkMode) document.body.classList.add('dark-mode');
    else document.body.classList.remove('dark-mode');
    
    if (chartInstance) chartInstance.update();
    if (trendChartInstance) trendChartInstance.update();
}

function askAI() {
    const btn = document.getElementById('ai-send-btn');
    const body = document.getElementById('ai-body');
    
    btn.disabled = true;
    btn.innerText = "Düşünüyor...";
    
    setTimeout(() => {
        const advices = [
            "Görünüşe göre market harcamaların bu ay oldukça yüksek. Belki toptan alışveriş yapmayı düşünebilirsin.",
            "Kumbara hedeflerine sadık kalıyorsun, harika! Bu disiplini bozma.",
            "Aboneliklerin gereksiz yere bütçeni sömürüyor olabilir mi? Kullanmadığın servisleri iptal edebilirsin.",
            "Aylık bütçenin büyük kısmını Eğlence'ye ayırmışsın. Yatırım oranını biraz artırmak mantıklı olabilir."
        ];
        const randomAdvice = advices[Math.floor(Math.random() * advices.length)];
        
        const msgDiv = document.createElement('div');
        msgDiv.className = 'ai-message bot';
        msgDiv.innerText = randomAdvice;
        body.appendChild(msgDiv);
        body.scrollTop = body.scrollHeight;
        
        btn.disabled = false;
        btn.innerText = "Finansal Tavsiye İste 🚀";
    }, 1500);
}

function toggleAIChat() {
    const chat = document.getElementById('ai-chat-window');
    chat.classList.toggle('hidden');
}

function resetAllData() {
    if(confirm(t('confirmResetAll'))) {
        localStorage.removeItem('mock_wallets');
        localStorage.removeItem('mock_transactions');
        localStorage.removeItem('mock_subscriptions');
        alert("Sistem sıfırlandı. Tüm test verileri silindi.");
        logout();
    }
}
