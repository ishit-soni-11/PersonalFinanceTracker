// Dashboard Manager
class DashboardManager {
    constructor() {
        this.transactions = [];
        this.categories = [];
        this.expensesChart = null;
        this.incomeExpensesChart = null;
        this.totalIncomeDisplay = document.getElementById('totalIncome');
        this.totalExpensesDisplay = document.getElementById('totalExpenses');
        this.netBalanceDisplay = document.getElementById('netBalance');
        this.recentTransactionsList = document.getElementById('recentTransactionsList');
    }

    setTransactions(transactions) {
        this.transactions = transactions;
    }

    setCategories(categories) {
        this.categories = categories;
    }

    async loadDashboard() {
        this.calculateStats();
        this.renderRecentTransactions();
        this.renderCharts();
    }

    calculateStats() {
        const income = this.transactions
            .filter(t => t.type === 1)
            .reduce((sum, t) => sum + t.amount, 0);

        const expenses = this.transactions
            .filter(t => t.type === 2)
            .reduce((sum, t) => sum + t.amount, 0);

        const balance = income - expenses;

        this.totalIncomeDisplay.textContent = `$${income.toFixed(2)}`;
        this.totalExpensesDisplay.textContent = `$${expenses.toFixed(2)}`;
        this.netBalanceDisplay.textContent = `$${balance.toFixed(2)}`;

        // Color code balance
        if (balance >= 0) {
            this.netBalanceDisplay.style.color = 'var(--success-color)';
        } else {
            this.netBalanceDisplay.style.color = 'var(--danger-color)';
        }
    }

    renderRecentTransactions() {
        // Get last 5 transactions
        const recent = [...this.transactions]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        if (recent.length === 0) {
            this.recentTransactionsList.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 20px;">No transactions yet</p>';
            return;
        }

        this.recentTransactionsList.innerHTML = recent.map(transaction => {
            const category = this.categories.find(c => c.id === transaction.categoryId);
            const amountClass = transaction.type === 1 ? 'amount-income' : 'amount-expense';
            const amountPrefix = transaction.type === 1 ? '+' : '-';
            const date = new Date(transaction.date).toLocaleDateString();

            return `
                <div class="transaction-item">
                    <div class="transaction-info">
                        <div class="transaction-description">${transaction.description}</div>
                        <div class="transaction-category">${category ? category.name : 'Unknown'}</div>
                    </div>
                    <div class="transaction-date">${date}</div>
                    <div class="transaction-amount ${amountClass}">
                        ${amountPrefix}$${Math.abs(transaction.amount).toFixed(2)}
                    </div>
                </div>
            `;
        }).join('');
    }

    renderCharts() {
        this.renderExpensesChart();
        this.renderIncomeExpensesChart();
    }

    renderExpensesChart() {
        const ctx = document.getElementById('expensesChart');
        if (!ctx) return;

        // Calculate expenses by category
        const expensesByCategory = {};
        this.transactions
            .filter(t => t.type === 2) // Only expenses
            .forEach(t => {
                if (!expensesByCategory[t.categoryId]) {
                    expensesByCategory[t.categoryId] = 0;
                }
                expensesByCategory[t.categoryId] += t.amount;
            });

        // Prepare data for chart
        const labels = [];
        const data = [];
        const colors = [];

        Object.entries(expensesByCategory).forEach(([categoryId, amount]) => {
            const category = this.categories.find(c => c.id === parseInt(categoryId));
            if (category) {
                labels.push(category.name);
                data.push(amount);
                colors.push(category.color);
            }
        });

        // Destroy existing chart if it exists
        if (this.expensesChart) {
            this.expensesChart.destroy();
        }

        // Create new chart
        if (data.length === 0) {
            ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
            const parent = ctx.parentElement;
            const noDataMsg = parent.querySelector('.no-data-message');
            if (!noDataMsg) {
                const msg = document.createElement('p');
                msg.className = 'no-data-message';
                msg.style.cssText = 'text-align: center; color: var(--text-light); padding: 20px;';
                msg.textContent = 'No expense data available';
                parent.appendChild(msg);
            }
            return;
        }

        // Remove no data message if it exists
        const parent = ctx.parentElement;
        const noDataMsg = parent.querySelector('.no-data-message');
        if (noDataMsg) {
            noDataMsg.remove();
        }

        this.expensesChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: $${value.toFixed(2)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    renderIncomeExpensesChart() {
        const ctx = document.getElementById('incomeExpensesChart');
        if (!ctx) return;

        // Group transactions by month
        const monthlyData = {};

        this.transactions.forEach(t => {
            const date = new Date(t.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = { income: 0, expenses: 0 };
            }

            if (t.type === 1) {
                monthlyData[monthKey].income += t.amount;
            } else {
                monthlyData[monthKey].expenses += t.amount;
            }
        });

        // Sort by month and get last 6 months
        const sortedMonths = Object.keys(monthlyData).sort().slice(-6);

        const labels = sortedMonths.map(key => {
            const [year, month] = key.split('-');
            const date = new Date(year, parseInt(month) - 1);
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });

        const incomeData = sortedMonths.map(key => monthlyData[key].income);
        const expensesData = sortedMonths.map(key => monthlyData[key].expenses);

        // Destroy existing chart if it exists
        if (this.incomeExpensesChart) {
            this.incomeExpensesChart.destroy();
        }

        // Create new chart
        if (labels.length === 0) {
            ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
            const parent = ctx.parentElement;
            const noDataMsg = parent.querySelector('.no-data-message');
            if (!noDataMsg) {
                const msg = document.createElement('p');
                msg.className = 'no-data-message';
                msg.style.cssText = 'text-align: center; color: var(--text-light); padding: 20px;';
                msg.textContent = 'No transaction data available';
                parent.appendChild(msg);
            }
            return;
        }

        // Remove no data message if it exists
        const parent = ctx.parentElement;
        const noDataMsg = parent.querySelector('.no-data-message');
        if (noDataMsg) {
            noDataMsg.remove();
        }

        this.incomeExpensesChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Income',
                        data: incomeData,
                        backgroundColor: 'rgba(39, 174, 96, 0.7)',
                        borderColor: 'rgba(39, 174, 96, 1)',
                        borderWidth: 2
                    },
                    {
                        label: 'Expenses',
                        data: expensesData,
                        backgroundColor: 'rgba(231, 76, 60, 0.7)',
                        borderColor: 'rgba(231, 76, 60, 1)',
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function (value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return `${context.dataset.label}: $${context.parsed.y.toFixed(2)}`;
                            }
                        }
                    }
                }
            }
        });
    }
}
