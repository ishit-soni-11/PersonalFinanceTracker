// Transactions Manager
class TransactionsManager {
    constructor() {
        this.transactions = [];
        this.categories = [];
        this.filteredTransactions = [];
        this.transactionsList = document.getElementById('transactionsList');
        this.addTransactionBtn = document.getElementById('addTransactionBtn');
        this.typeFilter = document.getElementById('transactionTypeFilter');
        this.categoryFilter = document.getElementById('transactionCategoryFilter');

        this.init();
    }

    init() {
        this.addTransactionBtn.addEventListener('click', () => this.showAddTransactionModal());
        this.typeFilter.addEventListener('change', () => this.filterTransactions());
        this.categoryFilter.addEventListener('change', () => this.filterTransactions());
    }

    async loadTransactions() {
        try {
            this.transactions = await api.getTransactions();
            this.filteredTransactions = [...this.transactions];
            this.renderTransactions();
        } catch (error) {
            showNotification('Failed to load transactions', 'error');
        }
    }

    setCategories(categories) {
        this.categories = categories;
        this.updateCategoryFilter();
    }

    updateCategoryFilter() {
        this.categoryFilter.innerHTML = '<option value="">All Categories</option>';
        this.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            this.categoryFilter.appendChild(option);
        });
    }

    filterTransactions() {
        const typeFilter = this.typeFilter.value;
        const categoryFilter = this.categoryFilter.value;

        this.filteredTransactions = this.transactions.filter(transaction => {
            const matchesType = !typeFilter || transaction.type == typeFilter;
            const matchesCategory = !categoryFilter || transaction.categoryId == categoryFilter;
            return matchesType && matchesCategory;
        });

        this.renderTransactions();
    }

    renderTransactions() {
        if (this.filteredTransactions.length === 0) {
            this.transactionsList.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 40px;">No transactions found</p>';
            return;
        }

        // Sort by date (newest first)
        const sorted = [...this.filteredTransactions].sort((a, b) =>
            new Date(b.date) - new Date(a.date)
        );

        this.transactionsList.innerHTML = sorted.map(transaction => {
            const category = this.categories.find(c => c.id === transaction.categoryId);
            const amountClass = transaction.type === 1 ? 'amount-income' : 'amount-expense';
            const amountPrefix = transaction.type === 1 ? '+' : '-';
            const date = new Date(transaction.date).toLocaleDateString();

            return `
                <div class="data-item">
                    <div class="data-item-info">
                        <div class="data-item-title">${transaction.description}</div>
                        <div class="data-item-subtitle">
                            ${category ? category.name : 'Unknown'} • ${date}
                        </div>
                    </div>
                    <div class="data-item-amount ${amountClass}">
                        ${amountPrefix}$${Math.abs(transaction.amount).toFixed(2)}
                    </div>
                    <div class="data-item-actions">
                        <button class="btn btn-secondary btn-small" onclick="transactionsManager.editTransaction(${transaction.id})">Edit</button>
                        <button class="btn btn-danger btn-small" onclick="transactionsManager.deleteTransaction(${transaction.id})">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    showAddTransactionModal() {
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modal = document.getElementById('modal');

        modalTitle.textContent = 'Add Transaction';
        modalBody.innerHTML = `
            <form id="transactionForm">
                <div class="form-group">
                    <label for="transactionDescription">Description</label>
                    <input type="text" id="transactionDescription" required maxlength="500">
                </div>
                <div class="form-group">
                    <label for="transactionAmount">Amount</label>
                    <input type="number" id="transactionAmount" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="transactionType">Type</label>
                    <select id="transactionType" required>
                        <option value="2">Expense</option>
                        <option value="1">Income</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="transactionCategory">Category</label>
                    <select id="transactionCategory" required>
                        ${this.getCategoryOptions()}
                    </select>
                </div>
                <div class="form-group">
                    <label for="transactionDate">Date</label>
                    <input type="date" id="transactionDate" required value="${new Date().toISOString().split('T')[0]}">
                </div>
                <button type="submit" class="btn btn-primary">Add Transaction</button>
            </form>
        `;

        modal.classList.add('active');

        const form = document.getElementById('transactionForm');
        const typeSelect = document.getElementById('transactionType');

        // Update category options when type changes
        typeSelect.addEventListener('change', () => {
            const categorySelect = document.getElementById('transactionCategory');
            categorySelect.innerHTML = this.getCategoryOptions(typeSelect.value);
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.createTransaction();
        });
    }

    getCategoryOptions(type = null) {
        const filteredCategories = type
            ? this.categories.filter(c => c.type == type)
            : this.categories.filter(c => c.type === 2); // Default to expense categories

        if (filteredCategories.length === 0) {
            return '<option value="">No categories available</option>';
        }

        return filteredCategories.map(category =>
            `<option value="${category.id}">${category.name}</option>`
        ).join('');
    }

    async createTransaction() {
        const description = document.getElementById('transactionDescription').value;
        const amount = parseFloat(document.getElementById('transactionAmount').value);
        const type = parseInt(document.getElementById('transactionType').value);
        const categoryId = parseInt(document.getElementById('transactionCategory').value);
        const date = document.getElementById('transactionDate').value;

        try {
            await api.createTransaction({
                description,
                amount,
                type,
                categoryId,
                date: new Date(date).toISOString()
            });

            showNotification('Transaction created successfully', 'success');
            closeModal();
            await this.loadTransactions();

            // Reload dashboard
            if (window.dashboardManager) {
                await window.dashboardManager.loadDashboard();
            }
        } catch (error) {
            showNotification(error.message || 'Failed to create transaction', 'error');
        }
    }

    async editTransaction(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (!transaction) return;

        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modal = document.getElementById('modal');

        modalTitle.textContent = 'Edit Transaction';
        modalBody.innerHTML = `
            <form id="editTransactionForm">
                <div class="form-group">
                    <label for="editTransactionDescription">Description</label>
                    <input type="text" id="editTransactionDescription" value="${transaction.description}" required maxlength="500">
                </div>
                <div class="form-group">
                    <label for="editTransactionAmount">Amount</label>
                    <input type="number" id="editTransactionAmount" value="${transaction.amount}" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="editTransactionType">Type</label>
                    <select id="editTransactionType" required>
                        <option value="2" ${transaction.type === 2 ? 'selected' : ''}>Expense</option>
                        <option value="1" ${transaction.type === 1 ? 'selected' : ''}>Income</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="editTransactionCategory">Category</label>
                    <select id="editTransactionCategory" required>
                        ${this.getCategoryOptionsForEdit(transaction.type, transaction.categoryId)}
                    </select>
                </div>
                <div class="form-group">
                    <label for="editTransactionDate">Date</label>
                    <input type="date" id="editTransactionDate" value="${transaction.date.split('T')[0]}" required>
                </div>
                <button type="submit" class="btn btn-primary">Update Transaction</button>
            </form>
        `;

        modal.classList.add('active');

        const form = document.getElementById('editTransactionForm');
        const typeSelect = document.getElementById('editTransactionType');

        typeSelect.addEventListener('change', () => {
            const categorySelect = document.getElementById('editTransactionCategory');
            categorySelect.innerHTML = this.getCategoryOptions(typeSelect.value);
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.updateTransaction(id);
        });
    }

    getCategoryOptionsForEdit(type, selectedId) {
        const filteredCategories = this.categories.filter(c => c.type == type);

        return filteredCategories.map(category =>
            `<option value="${category.id}" ${category.id === selectedId ? 'selected' : ''}>${category.name}</option>`
        ).join('');
    }

    async updateTransaction(id) {
        const description = document.getElementById('editTransactionDescription').value;
        const amount = parseFloat(document.getElementById('editTransactionAmount').value);
        const type = parseInt(document.getElementById('editTransactionType').value);
        const categoryId = parseInt(document.getElementById('editTransactionCategory').value);
        const date = document.getElementById('editTransactionDate').value;

        try {
            await api.updateTransaction(id, {
                description,
                amount,
                type,
                categoryId,
                date: new Date(date).toISOString()
            });

            showNotification('Transaction updated successfully', 'success');
            closeModal();
            await this.loadTransactions();

            if (window.dashboardManager) {
                await window.dashboardManager.loadDashboard();
            }
        } catch (error) {
            showNotification(error.message || 'Failed to update transaction', 'error');
        }
    }

    async deleteTransaction(id) {
        if (!confirm('Are you sure you want to delete this transaction?')) {
            return;
        }

        try {
            await api.deleteTransaction(id);
            showNotification('Transaction deleted successfully', 'success');
            await this.loadTransactions();

            if (window.dashboardManager) {
                await window.dashboardManager.loadDashboard();
            }
        } catch (error) {
            showNotification(error.message || 'Failed to delete transaction', 'error');
        }
    }
}

// Helper function to close modal
function closeModal() {
    const modal = document.getElementById('modal');
    modal.classList.remove('active');
}

// Close modal when clicking outside or on close button
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('modal');
    const modalClose = document.querySelector('.modal-close');

    modalClose.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
});
