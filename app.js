/**
 * Main application controller for Flux.
 * Orchestrates the UI rendering, state management, and event handling.
 * Wrapped in an IIFE to provide local scope and file:/// protocol compatibility.
 */
(function () {
    const Utils = window.Utils;
    const Storage = window.Storage;
    const Auth = window.Auth;

    /**
     * @typedef {Object} AppState
     * @property {number} version - State schema version.
     * @property {Object} settings - User preferences (currency, budget, appName).
     * @property {Array<Object>} transactions - List of financial records.
     */

    /** @type {string|null} The username of the currently logged-in user. */
    let currentUser = Auth.getSession();

    /** @type {AppState} The current application state. */
    let state = Storage.load(currentUser);

    /** @type {number|null} Timeout ID for the undo notification. */
    let undoTimeout = null;

    /** @type {Object|null} Cached copy of the last deleted transaction for undo support. */
    let lastDeletedTransaction = null;

    // Constants
    const CATEGORIES = {
        expense: ['Food', 'Transport', 'Rent', 'Shopping', 'Health', 'Entertainment', 'Education', 'Bills', 'Money Keeping', 'Money Pending', 'Money Send', 'Other'],
        income: ['Salary', 'Freelance', 'Investment', 'Gift', 'Money Keeping', 'Money Pending', 'Money Receive', 'Other']
    };

    /**
     * UI Elements
     */
    const elements = {
        // Auth
        authScreen: document.getElementById('auth-screen'),
        appContainer: document.getElementById('app-container'),
        loginForm: document.getElementById('login-form'),
        signupForm: document.getElementById('signup-form'),
        showSignup: document.getElementById('show-signup'),
        showLogin: document.getElementById('show-login'),
        loginBtn: document.getElementById('login-btn'),
        signupBtn: document.getElementById('signup-btn'),
        logoutBtn: document.getElementById('logout-btn'),

        // Header
        dynamicAppName: document.getElementById('dynamic-app-name'),

        // Dashboard
        totalBalance: document.getElementById('total-balance'),
        totalIncome: document.getElementById('total-income'),
        totalExpenses: document.getElementById('total-expenses'),
        budgetPercent: document.getElementById('budget-percent'),
        budgetProgress: document.getElementById('budget-progress'),
        budgetStatus: document.getElementById('budget-status'),
        transactionsList: document.getElementById('transactions-list'),
        searchInput: document.getElementById('search-input'),
        filterToggle: document.getElementById('filter-toggle'),
        filtersPanel: document.getElementById('filters-panel'),
        filterCategory: document.getElementById('filter-category'),
        filterType: document.getElementById('filter-type'),
        filterSort: document.getElementById('filter-sort'),
        addBtn: document.getElementById('add-transaction-btn'),
        settingsBtn: document.getElementById('settings-btn'),
        transactionModal: document.getElementById('transaction-modal'),
        settingsModal: document.getElementById('settings-modal'),
        transactionForm: document.getElementById('transaction-form'),
        cancelTransaction: document.getElementById('cancel-transaction'),
        closeSettings: document.getElementById('close-settings'),
        toastContainer: document.getElementById('toast-container'),
        spendChart: document.getElementById('spend-chart'),
        settingsAppName: document.getElementById('settings-app-name'),
        settingsCurrency: document.getElementById('settings-currency'),
        settingsBudget: document.getElementById('settings-budget'),
        exportCsv: document.getElementById('export-csv'),
        importJsonBtn: document.getElementById('import-json-btn'),
        importJsonFile: document.getElementById('import-json-file'),
        resetData: document.getElementById('reset-data')
    };

    /**
     * State Management
     */
    /**
     * Updates the application state and persists it to local storage.
     * Triggers a global re-render of the UI.
     * @param {Partial<AppState>} newState - The new state properties to merge.
     */
    const setState = (newState) => {
        state = { ...state, ...newState };
        Storage.save(currentUser, state);
        render();
    };

    /**
     * Displays a temporary toast notification at the bottom of the screen.
     * Supports an optional action button (e.g., for Undo).
     * @param {string} message - The message to display.
     * @param {string|null} [actionText=null] - Text for the action button.
     * @param {Function|null} [actionCallback=null] - Callback for the action button.
     * @param {number} [duration=5000] - Visibility duration in milliseconds.
     */
    const showToast = (message, actionText = null, actionCallback = null, duration = 5000) => {
        const toast = document.createElement('div');
        toast.className = 'toast';

        const span = document.createElement('span');
        span.textContent = message;
        toast.appendChild(span);

        if (actionText && actionCallback) {
            const btn = document.createElement('button');
            btn.className = 'btn text';
            btn.style.color = 'var(--color-primary)';
            btn.textContent = actionText;
            btn.onclick = () => {
                actionCallback();
                toast.remove();
            };
            toast.appendChild(btn);
        }

        elements.toastContainer.appendChild(toast);
        setTimeout(() => {
            if (toast.parentElement) toast.remove();
        }, duration);
    };

    /**
     * CRUD Operations
     */
    /**
     * Adds a new transaction to the user's records.
     * @param {Object} transaction - The transaction data from the form.
     */
    const addTransaction = (transaction) => {
        const newTransaction = {
            ...transaction,
            id: Utils.generateId(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        setState({ transactions: [newTransaction, ...state.transactions] });
    };

    /**
     * Updates an existing transaction by its ID.
     * @param {string} id - The unique ID of the transaction.
     * @param {Partial<Object>} updates - The fields to update.
     */
    const updateTransaction = (id, updates) => {
        const transactions = state.transactions.map(t =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
        );
        setState({ transactions });
    };

    /**
     * Deletes a transaction and provides a temporary "Undo" option.
     * @param {string} id - The unique ID of the transaction to remove.
     */
    const deleteTransaction = (id) => {
        const transaction = state.transactions.find(t => t.id === id);
        if (!transaction) return;

        lastDeletedTransaction = transaction;
        const transactions = state.transactions.filter(t => t.id !== id);
        setState({ transactions });

        showToast('Transaction deleted', 'Undo', () => {
            setState({ transactions: [lastDeletedTransaction, ...state.transactions] });
            lastDeletedTransaction = null;
        });
    };

    /**
     * Rendering Logic
     */
    /**
     * Updates the application's visual title and header text.
     */
    const renderAppName = () => {
        const name = state.settings.appName || 'Flux';
        elements.dynamicAppName.textContent = name;
        document.title = name + ' | Expense Tracker';
    };

    /**
     * Renders the budget progress bar and status text.
     * Calculates percentages based on current month's expenses.
     */
    const renderBudget = () => {
        const budget = state.settings.budget || 0;
        const currentMonth = new Date().toISOString().slice(0, 7);
        const monthExpenses = state.transactions
            .filter(t => t.type === 'expense' && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);

        if (budget === 0) {
            elements.budgetPercent.textContent = '0%';
            elements.budgetProgress.style.width = '0%';
            elements.budgetStatus.textContent = 'Set a budget in settings';
            return;
        }

        const percent = Math.min(Math.round((monthExpenses / budget) * 100), 100);
        elements.budgetPercent.textContent = percent + '%';
        elements.budgetProgress.style.width = percent + '%';

        const remaining = budget - monthExpenses;
        elements.budgetStatus.textContent = remaining >= 0
            ? Utils.formatCurrency(remaining, state.settings.currency) + ' remaining of ' + Utils.formatCurrency(budget, state.settings.currency)
            : Utils.formatCurrency(Math.abs(remaining), state.settings.currency) + ' over budget!';

        if (percent >= 100) {
            elements.budgetProgress.style.backgroundColor = '#ff453a';
        } else if (percent >= 80) {
            elements.budgetProgress.style.backgroundColor = '#ff9f0a';
        } else {
            elements.budgetProgress.style.backgroundColor = '#0a84ff';
        }
    };

    /**
     * Updates the dashboard summary cards (Balance, Income, Expenses).
     */
    const renderSummary = () => {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const currentMonthTrans = state.transactions.filter(t => t.date.startsWith(currentMonth));
        const income = currentMonthTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expense = currentMonthTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const balance = income - expense;

        elements.totalBalance.textContent = Utils.formatCurrency(balance, state.settings.currency);
        elements.totalBalance.className = 'amount ' + (balance >= 0 ? 'positive' : 'negative');
        elements.totalIncome.textContent = Utils.formatCurrency(income, state.settings.currency);
        elements.totalExpenses.textContent = Utils.formatCurrency(expense, state.settings.currency);
    };

    /**
     * Renders the filtered and sorted list of transactions.
     * Groups items by date for better readability.
     */
    const renderTransactions = () => {
        const searchTerm = elements.searchInput.value.toLowerCase();
        const categoryFilter = elements.filterCategory.value;
        const typeFilter = elements.filterType.value;
        const sortBy = elements.filterSort.value;

        let filtered = state.transactions.filter(t => {
            const matchesSearch = (t.note || '').toLowerCase().includes(searchTerm) || t.category.toLowerCase().includes(searchTerm);
            const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
            const matchesType = typeFilter === 'all' || t.type === typeFilter;
            return matchesSearch && matchesCategory && matchesType;
        });

        filtered.sort((a, b) => {
            switch (sortBy) {
                case 'date-asc': return new Date(a.date) - new Date(b.date);
                case 'amount-desc': return b.amount - a.amount;
                case 'amount-asc': return a.amount - b.amount;
                case 'date-desc':
                default: return new Date(b.date) - new Date(a.date);
            }
        });

        if (filtered.length === 0) {
            elements.transactionsList.innerHTML = '<div class="empty-state"><p>' + (searchTerm ? 'No results found.' : 'No transactions yet.') + '</p></div>';
            return;
        }

        const groups = filtered.reduce((acc, t) => {
            if (!acc[t.date]) acc[t.date] = { items: [], total: 0 };
            acc[t.date].items.push(t);
            acc[t.date].total += (t.type === 'income' ? t.amount : -t.amount);
            return acc;
        }, {});

        elements.transactionsList.innerHTML = Object.keys(groups).map(date => {
            const group = groups[date];
            const dateObj = new Date(date);
            const dateLabel = dateObj.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
            return '<div class="transaction-group"><div class="group-header"><span>' + dateLabel + '</span><span class="amount-badge ' + (group.total >= 0 ? 'income' : 'expense') + '">' + (group.total >= 0 ? '+' : '') + Utils.formatCurrency(group.total, state.settings.currency) + '</span></div>' +
                group.items.map(t => '<div class="transaction-item" data-id="' + t.id + '"><div class="transaction-icon">' + (t.type === 'income' ? '↓' : '↑') + '</div><div class="transaction-info"><div class="transaction-note">' + Utils.sanitize(t.note || t.category) + '</div><div class="transaction-meta">' + t.category + (t.paymentMethod ? ' • ' + t.paymentMethod : '') + '</div></div><div class="transaction-amount"><span class="amount-badge ' + (t.type === 'income' ? 'income' : 'expense') + '">' + (t.type === 'income' ? '+' : '-') + Utils.formatCurrency(t.amount, state.settings.currency) + '</span></div></div>').join('') + '</div>';
        }).join('');
    };

    /**
     * Draws the spending history bar chart on the HTML5 Canvas.
     * Visualizes the last 7 days of expenses.
     */
    const drawChart = () => {
        const canvas = elements.spendChart;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        const width = rect.width;
        const height = rect.height;
        const today = new Date();
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(today.getDate() - (6 - i));
            return Utils.formatDateInput(d);
        });
        const data = days.map(day => state.transactions.filter(t => t.type === 'expense' && t.date === day).reduce((sum, t) => sum + t.amount, 0));
        const max = Math.max(...data, 100);
        const padding = 20;
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        ctx.clearRect(0, 0, width, height);
        const barWidth = (chartWidth / days.length) * 0.6;
        const barGap = (chartWidth / days.length) * 0.4;
        data.forEach((val, i) => {
            const x = padding + i * (barWidth + barGap);
            const h = (val / max) * chartHeight * 0.8;
            const y = height - padding - h;
            ctx.fillStyle = val === Math.max(...data) && val > 0 ? '#0a84ff' : '#2c2c2e';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, barWidth, h, 4); else ctx.rect(x, y, barWidth, h);
            ctx.fill();
            ctx.fillStyle = '#6e6e73';
            ctx.font = '10px Inter';
            ctx.textAlign = 'center';
            const dayName = new Date(days[i]).toLocaleDateString(undefined, { weekday: 'narrow' });
            ctx.fillText(dayName, x + barWidth / 2, height - 5);
        });
    };

    /**
     * Performs a full UI re-render by calling all specific render functions.
     * Also updates the category filter dropdown dynamically.
     */
    const render = () => {
        renderAppName();
        renderSummary();
        renderBudget();
        renderTransactions();
        drawChart();
        const allCategories = [...new Set(state.transactions.map(t => t.category))].sort();
        const currentFilter = elements.filterCategory.value;
        elements.filterCategory.innerHTML = '<option value="all">All Categories</option>' +
            allCategories.map(c => '<option value="' + c + '"' + (c === currentFilter ? ' selected' : '') + '>' + c + '</option>').join('');
    };

    /**
     * Auth Event Handlers
     */
    /**
     * Attaches event listeners for the authentication screen.
     * Handles signup/login toggles and form submissions.
     */
    const setupAuthListeners = () => {
        elements.showSignup.onclick = (e) => {
            e.preventDefault();
            elements.loginForm.classList.add('hidden');
            elements.signupForm.classList.remove('hidden');
        };
        elements.showLogin.onclick = (e) => {
            e.preventDefault();
            elements.signupForm.classList.add('hidden');
            elements.loginForm.classList.remove('hidden');
        };
        elements.loginBtn.onclick = () => {
            const username = document.getElementById('login-username').value;
            const pass = document.getElementById('login-password').value;
            const res = Auth.login(username, pass);
            if (res.success) {
                currentUser = Auth.getSession();
                state = Storage.load(currentUser);
                elements.authScreen.classList.add('hidden');
                elements.appContainer.classList.remove('hidden');
                render();
                showToast('Welcome back, ' + username + '!');
            } else {
                alert(res.message);
            }
        };
        elements.signupBtn.onclick = () => {
            const username = document.getElementById('signup-username').value;
            const pass = document.getElementById('signup-password').value;
            const res = Auth.signup(username, pass);
            if (res.success) {
                alert(res.message);
                elements.showLogin.click();
            } else {
                alert(res.message);
            }
        };
        elements.logoutBtn.onclick = () => Auth.logout();
    };

    /**
     * Dashboard Event Handlers
     */
    /**
     * Initializes the application.
     * Sets up event listeners for the dashboard and checks for an active session.
     */
    const init = () => {
        setupAuthListeners();

        if (currentUser) {
            elements.authScreen.classList.add('hidden');
            elements.appContainer.classList.remove('hidden');
            render();
        }

        elements.addBtn.onclick = () => {
            document.getElementById('modal-title').textContent = 'New Transaction';
            elements.transactionForm.reset();
            document.getElementById('transaction-id').value = '';
            document.getElementById('trans-date').value = Utils.formatDateInput(new Date());
            updateCategoryDatalist('expense');
            elements.transactionModal.classList.remove('hidden');
            elements.transactionModal.querySelector('input[type="number"]').focus();
        };

        const updateCategoryDatalist = (type) => {
            const cats = CATEGORIES[type];
            elements.transactionForm.querySelector('#trans-category').innerHTML =
                '<option value="" disabled selected>Select category</option>' +
                cats.map(c => '<option value="' + c + '">' + c + '</option>').join('');
        };

        const typeRadios = document.getElementsByName('type');
        typeRadios.forEach(radio => {
            radio.onchange = (e) => updateCategoryDatalist(e.target.value);
        });

        elements.cancelTransaction.onclick = () => elements.transactionModal.classList.add('hidden');

        elements.transactionForm.onsubmit = (e) => {
            e.preventDefault();
            const formData = new FormData(elements.transactionForm);
            const id = formData.get('id');
            const transaction = {
                type: formData.get('type'),
                amount: parseFloat(document.getElementById('trans-amount').value),
                category: document.getElementById('trans-category').value,
                date: document.getElementById('trans-date').value,
                note: document.getElementById('trans-note').value,
                paymentMethod: document.getElementById('trans-method').value
            };
            if (id) updateTransaction(id, transaction); else addTransaction(transaction);
            elements.transactionModal.classList.add('hidden');
        };

        elements.transactionsList.onclick = (e) => {
            const item = e.target.closest('.transaction-item');
            if (!item) return;
            const id = item.dataset.id;
            const transaction = state.transactions.find(t => t.id === id);
            document.getElementById('modal-title').textContent = 'Edit Transaction';
            document.getElementById('transaction-id').value = transaction.id;
            document.getElementById('trans-amount').value = transaction.amount;
            document.getElementById('trans-date').value = transaction.date;
            document.getElementById('trans-note').value = transaction.note || '';
            document.getElementById('trans-method').value = transaction.paymentMethod || '';
            typeRadios.forEach(r => r.checked = r.value === transaction.type);
            updateCategoryDatalist(transaction.type);
            document.getElementById('trans-category').value = transaction.category;
            let deleteBtn = elements.transactionForm.querySelector('.btn.danger');
            if (!deleteBtn) {
                deleteBtn = document.createElement('button');
                deleteBtn.type = 'button';
                deleteBtn.className = 'btn danger';
                deleteBtn.textContent = 'Delete';
                elements.transactionForm.querySelector('.modal-actions').prepend(deleteBtn);
            }
            deleteBtn.onclick = () => {
                deleteTransaction(id);
                elements.transactionModal.classList.add('hidden');
                deleteBtn.remove();
            };
            elements.transactionModal.classList.remove('hidden');
        };

        window.onkeydown = (e) => {
            if (e.key === 'Escape') {
                elements.transactionModal.classList.add('hidden');
                elements.settingsModal.classList.add('hidden');
            }
        };

        elements.settingsBtn.onclick = () => {
            elements.settingsAppName.value = state.settings.appName || 'Flux';
            elements.settingsCurrency.value = state.settings.currency;
            elements.settingsBudget.value = state.settings.budget || '';
            elements.settingsModal.classList.remove('hidden');
        };

        elements.closeSettings.onclick = () => {
            const appName = elements.settingsAppName.value || 'Flux';
            const currency = elements.settingsCurrency.value || '₹';
            const budget = parseFloat(elements.settingsBudget.value) || 0;
            setState({ settings: { ...state.settings, appName, currency, budget } });
            elements.settingsModal.classList.add('hidden');
        };

        elements.filterToggle.onclick = () => elements.filtersPanel.classList.toggle('hidden');
        elements.searchInput.oninput = () => renderTransactions();
        elements.filterCategory.onchange = () => renderTransactions();
        elements.filterType.onchange = () => renderTransactions();
        elements.filterSort.onchange = () => renderTransactions();

        elements.exportCsv.onclick = () => {
            const headers = ['Date', 'Type', 'Category', 'Amount', 'Note', 'Payment Method'];
            const rows = state.transactions.map(t => [t.date, t.type, t.category, t.amount, '"' + (t.note || '') + '"', t.paymentMethod || '']);
            const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = (state.settings.appName || 'flux') + '_export_' + new Date().toISOString().slice(0, 10) + '.csv';
            a.click();
        };

        elements.importJsonBtn.onclick = () => elements.importJsonFile.click();
        elements.importJsonFile.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if (!data.transactions || !Array.isArray(data.transactions)) throw new Error('Invalid format');
                    setState(data);
                    showToast('Data imported successfully');
                } catch (err) { alert('Failed to import JSON: ' + err.message); }
            };
            reader.readAsText(file);
        };

        elements.resetData.onclick = () => {
            if (confirm('Are you sure you want to reset your data? This cannot be undone.')) {
                Storage.clear(currentUser);
                window.location.reload();
            }
        };
    };

    init();
})();
