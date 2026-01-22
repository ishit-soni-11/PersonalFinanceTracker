// Main App Controller
class App {
    constructor() {
        this.currentView = 'dashboard';
        this.navButtons = document.querySelectorAll('.nav-btn');
        this.views = document.querySelectorAll('.view');

        // Initialize managers
        this.transactionsManager = new TransactionsManager();
        this.categoriesManager = new CategoriesManager();
        this.budgetsManager = new BudgetsManager();
        this.dashboardManager = new DashboardManager();

        // Make managers globally accessible
        window.transactionsManager = this.transactionsManager;
        window.categoriesManager = this.categoriesManager;
        window.budgetsManager = this.budgetsManager;
        window.dashboardManager = this.dashboardManager;

        this.init();
    }

    init() {
        // Navigation
        this.navButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const view = btn.dataset.view;
                this.switchView(view);
            });
        });
    }

    switchView(viewName) {
        // Update active nav button
        this.navButtons.forEach(btn => {
            if (btn.dataset.view === viewName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Update active view
        this.views.forEach(view => {
            if (view.id === `${viewName}View`) {
                view.classList.add('active');
            } else {
                view.classList.remove('active');
            }
        });

        this.currentView = viewName;
    }

    async loadAllData() {
        try {
            showNotification('Loading your data...', 'info');

            // Load categories first (needed by other managers)
            await this.categoriesManager.loadCategories();

            // Load transactions
            await this.transactionsManager.loadTransactions();

            // Load budgets
            await this.budgetsManager.loadBudgets();

            // Share data between managers
            this.dashboardManager.setTransactions(this.transactionsManager.transactions);
            this.dashboardManager.setCategories(this.categoriesManager.categories);
            this.budgetsManager.setCategories(this.categoriesManager.categories);
            this.budgetsManager.setTransactions(this.transactionsManager.transactions);

            // Load dashboard
            await this.dashboardManager.loadDashboard();

            showNotification('Data loaded successfully', 'success');
        } catch (error) {
            showNotification('Failed to load data. Please try again.', 'error');
            console.error('Error loading data:', error);
        }
    }
}

// Initialize app when DOM is ready
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new App();
    window.app = app;
});
