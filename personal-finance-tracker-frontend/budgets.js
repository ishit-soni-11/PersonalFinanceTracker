// Budgets Manager
class BudgetsManager {
    constructor() {
        this.budgets = [];
        this.categories = [];
        this.transactions = [];
        this.currentMonth = new Date().getMonth() + 1; // 1-12
        this.currentYear = new Date().getFullYear();
        this.budgetsList = document.getElementById('budgetsList');
        this.addBudgetBtn = document.getElementById('addBudgetBtn');
        this.currentMonthDisplay = document.getElementById('currentMonth');
        this.prevMonthBtn = document.getElementById('prevMonth');
        this.nextMonthBtn = document.getElementById('nextMonth');

        this.init();
    }

    init() {
        this.addBudgetBtn.addEventListener('click', () => this.showAddBudgetModal());
        this.prevMonthBtn.addEventListener('click', () => this.changeMonth(-1));
        this.nextMonthBtn.addEventListener('click', () => this.changeMonth(1));
        this.updateMonthDisplay();
    }

    setCategories(categories) {
        this.categories = categories;
    }

    setTransactions(transactions) {
        this.transactions = transactions;
    }

    changeMonth(delta) {
        this.currentMonth += delta;
        if (this.currentMonth > 12) {
            this.currentMonth = 1;
            this.currentYear++;
        } else if (this.currentMonth < 1) {
            this.currentMonth = 12;
            this.currentYear--;
        }
        this.updateMonthDisplay();
        this.renderBudgets();
    }

    updateMonthDisplay() {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];
        this.currentMonthDisplay.textContent = `${monthNames[this.currentMonth - 1]} ${this.currentYear}`;
    }

    async loadBudgets() {
        try {
            this.budgets = await api.getBudgets();
            this.renderBudgets();
        } catch (error) {
            showNotification('Failed to load budgets', 'error');
        }
    }

    renderBudgets() {
        const filtered = this.budgets.filter(b =>
            b.month === this.currentMonth && b.year === this.currentYear
        );

        if (filtered.length === 0) {
            this.budgetsList.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 40px;">No budgets for this month</p>';
            return;
        }

        this.budgetsList.innerHTML = filtered.map(budget => {
            const category = this.categories.find(c => c.id === budget.categoryId);
            const spent = this.calculateSpent(budget.categoryId, budget.month, budget.year);
            const percentage = (spent / budget.amount) * 100;
            const remaining = budget.amount - spent;

            let progressClass = '';
            if (percentage >= 100) progressClass = 'danger';
            else if (percentage >= 80) progressClass = 'warning';

            return `
                <div class="budget-card">
                    <div class="budget-header">
                        <div class="budget-category">${category ? category.name : 'Unknown'}</div>
                        <div class="budget-amount">$${budget.amount.toFixed(2)}</div>
                    </div>
                    <div class="budget-progress">
                        <div class="progress-bar">
                            <div class="progress-fill ${progressClass}" style="width: ${Math.min(percentage, 100)}%"></div>
                        </div>
                    </div>
                    <div class="budget-info">
                        <span>Spent: $${spent.toFixed(2)}</span>
                        <span>Remaining: $${remaining.toFixed(2)}</span>
                    </div>
                    <div class="budget-actions">
                        <button class="btn btn-secondary btn-small" onclick="budgetsManager.editBudget(${budget.id})">Edit</button>
                        <button class="btn btn-danger btn-small" onclick="budgetsManager.deleteBudget(${budget.id})">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    calculateSpent(categoryId, month, year) {
        return this.transactions
            .filter(t =>
                t.categoryId === categoryId &&
                t.type === 2 && // Only expenses
                new Date(t.date).getMonth() + 1 === month &&
                new Date(t.date).getFullYear() === year
            )
            .reduce((sum, t) => sum + t.amount, 0);
    }

    showAddBudgetModal() {
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modal = document.getElementById('modal');

        const expenseCategories = this.categories.filter(c => c.type === 2);

        if (expenseCategories.length === 0) {
            showNotification('Please create expense categories first', 'error');
            return;
        }

        modalTitle.textContent = 'Add Budget';
        modalBody.innerHTML = `
            <form id="budgetForm">
                <div class="form-group">
                    <label for="budgetCategory">Category</label>
                    <select id="budgetCategory" required>
                        ${expenseCategories.map(c =>
            `<option value="${c.id}">${c.name}</option>`
        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="budgetAmount">Amount</label>
                    <input type="number" id="budgetAmount" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="budgetMonth">Month</label>
                    <select id="budgetMonth" required>
                        ${this.getMonthOptions()}
                    </select>
                </div>
                <div class="form-group">
                    <label for="budgetYear">Year</label>
                    <input type="number" id="budgetYear" value="${this.currentYear}" min="2000" max="2100" required>
                </div>
                <button type="submit" class="btn btn-primary">Add Budget</button>
            </form>
        `;

        modal.classList.add('active');

        const form = document.getElementById('budgetForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.createBudget();
        });
    }

    getMonthOptions() {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];

        return monthNames.map((name, index) =>
            `<option value="${index + 1}" ${index + 1 === this.currentMonth ? 'selected' : ''}>${name}</option>`
        ).join('');
    }

    async createBudget() {
        const categoryId = parseInt(document.getElementById('budgetCategory').value);
        const amount = parseFloat(document.getElementById('budgetAmount').value);
        const month = parseInt(document.getElementById('budgetMonth').value);
        const year = parseInt(document.getElementById('budgetYear').value);

        try {
            await api.createBudget({
                categoryId,
                amount,
                month,
                year
            });

            showNotification('Budget created successfully', 'success');
            closeModal();
            await this.loadBudgets();
        } catch (error) {
            showNotification(error.message || 'Failed to create budget. A budget for this category and month may already exist.', 'error');
        }
    }

    async editBudget(id) {
        const budget = this.budgets.find(b => b.id === id);
        if (!budget) return;

        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modal = document.getElementById('modal');

        const expenseCategories = this.categories.filter(c => c.type === 2);

        modalTitle.textContent = 'Edit Budget';
        modalBody.innerHTML = `
            <form id="editBudgetForm">
                <div class="form-group">
                    <label for="editBudgetCategory">Category</label>
                    <select id="editBudgetCategory" required>
                        ${expenseCategories.map(c =>
            `<option value="${c.id}" ${c.id === budget.categoryId ? 'selected' : ''}>${c.name}</option>`
        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="editBudgetAmount">Amount</label>
                    <input type="number" id="editBudgetAmount" value="${budget.amount}" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="editBudgetMonth">Month</label>
                    <select id="editBudgetMonth" required>
                        ${this.getMonthOptionsForEdit(budget.month)}
                    </select>
                </div>
                <div class="form-group">
                    <label for="editBudgetYear">Year</label>
                    <input type="number" id="editBudgetYear" value="${budget.year}" min="2000" max="2100" required>
                </div>
                <button type="submit" class="btn btn-primary">Update Budget</button>
            </form>
        `;

        modal.classList.add('active');

        const form = document.getElementById('editBudgetForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.updateBudget(id);
        });
    }

    getMonthOptionsForEdit(selectedMonth) {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];

        return monthNames.map((name, index) =>
            `<option value="${index + 1}" ${index + 1 === selectedMonth ? 'selected' : ''}>${name}</option>`
        ).join('');
    }

    async updateBudget(id) {
        const categoryId = parseInt(document.getElementById('editBudgetCategory').value);
        const amount = parseFloat(document.getElementById('editBudgetAmount').value);
        const month = parseInt(document.getElementById('editBudgetMonth').value);
        const year = parseInt(document.getElementById('editBudgetYear').value);

        try {
            await api.updateBudget(id, {
                categoryId,
                amount,
                month,
                year
            });

            showNotification('Budget updated successfully', 'success');
            closeModal();
            await this.loadBudgets();
        } catch (error) {
            showNotification(error.message || 'Failed to update budget', 'error');
        }
    }

    async deleteBudget(id) {
        if (!confirm('Are you sure you want to delete this budget?')) {
            return;
        }

        try {
            await api.deleteBudget(id);
            showNotification('Budget deleted successfully', 'success');
            await this.loadBudgets();
        } catch (error) {
            showNotification(error.message || 'Failed to delete budget', 'error');
        }
    }
}
