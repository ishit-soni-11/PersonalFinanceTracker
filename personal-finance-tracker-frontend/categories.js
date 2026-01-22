// Categories Manager
class CategoriesManager {
    constructor() {
        this.categories = [];
        this.currentType = 2; // Default to expense categories
        this.categoriesList = document.getElementById('categoriesList');
        this.addCategoryBtn = document.getElementById('addCategoryBtn');
        this.categoryTabs = document.querySelectorAll('.category-tabs .tab-btn');

        this.init();
    }

    init() {
        this.addCategoryBtn.addEventListener('click', () => this.showAddCategoryModal());

        this.categoryTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                this.currentType = parseInt(tab.dataset.type);
                this.categoryTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.renderCategories();
            });
        });
    }

    async loadCategories() {
        try {
            this.categories = await api.getCategories();
            this.renderCategories();

            // Update transactions manager with categories
            if (window.transactionsManager) {
                window.transactionsManager.setCategories(this.categories);
            }
        } catch (error) {
            showNotification('Failed to load categories', 'error');
        }
    }

    renderCategories() {
        const filtered = this.categories.filter(c => c.type === this.currentType);

        if (filtered.length === 0) {
            this.categoriesList.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 40px; grid-column: 1/-1;">No categories found</p>';
            return;
        }

        this.categoriesList.innerHTML = filtered.map(category => `
            <div class="category-card" style="border-left-color: ${category.color}">
                <div class="category-header">
                    <div class="category-name">${category.name}</div>
                    <div style="width: 30px; height: 30px; background: ${category.color}; border-radius: 50%;"></div>
                </div>
                <div class="category-description">
                    ${category.description || 'No description'}
                </div>
                <div class="category-actions">
                    <button class="btn btn-secondary btn-small" onclick="categoriesManager.editCategory(${category.id})">Edit</button>
                    <button class="btn btn-danger btn-small" onclick="categoriesManager.deleteCategory(${category.id})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    showAddCategoryModal() {
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modal = document.getElementById('modal');

        modalTitle.textContent = 'Add Category';
        modalBody.innerHTML = `
            <form id="categoryForm">
                <div class="form-group">
                    <label for="categoryName">Name</label>
                    <input type="text" id="categoryName" required maxlength="100">
                </div>
                <div class="form-group">
                    <label for="categoryDescription">Description</label>
                    <textarea id="categoryDescription"></textarea>
                </div>
                <div class="form-group">
                    <label for="categoryType">Type</label>
                    <select id="categoryType" required>
                        <option value="2" ${this.currentType === 2 ? 'selected' : ''}>Expense</option>
                        <option value="1" ${this.currentType === 1 ? 'selected' : ''}>Income</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="categoryColor">Color</label>
                    <div class="color-picker-group">
                        <input type="color" id="categoryColor" value="#3498db">
                        <input type="text" id="categoryColorHex" value="#3498db" maxlength="7" placeholder="#3498db">
                    </div>
                </div>
                <button type="submit" class="btn btn-primary">Add Category</button>
            </form>
        `;

        modal.classList.add('active');

        // Sync color picker and text input
        const colorPicker = document.getElementById('categoryColor');
        const colorHex = document.getElementById('categoryColorHex');

        colorPicker.addEventListener('input', (e) => {
            colorHex.value = e.target.value;
        });

        colorHex.addEventListener('input', (e) => {
            if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
                colorPicker.value = e.target.value;
            }
        });

        const form = document.getElementById('categoryForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.createCategory();
        });
    }

    async createCategory() {
        const name = document.getElementById('categoryName').value;
        const description = document.getElementById('categoryDescription').value;
        const type = parseInt(document.getElementById('categoryType').value);
        const color = document.getElementById('categoryColor').value;

        try {
            await api.createCategory({
                name,
                description,
                type,
                color
            });

            showNotification('Category created successfully', 'success');
            closeModal();
            await this.loadCategories();
        } catch (error) {
            showNotification(error.message || 'Failed to create category', 'error');
        }
    }

    async editCategory(id) {
        const category = this.categories.find(c => c.id === id);
        if (!category) return;

        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modal = document.getElementById('modal');

        modalTitle.textContent = 'Edit Category';
        modalBody.innerHTML = `
            <form id="editCategoryForm">
                <div class="form-group">
                    <label for="editCategoryName">Name</label>
                    <input type="text" id="editCategoryName" value="${category.name}" required maxlength="100">
                </div>
                <div class="form-group">
                    <label for="editCategoryDescription">Description</label>
                    <textarea id="editCategoryDescription">${category.description || ''}</textarea>
                </div>
                <div class="form-group">
                    <label for="editCategoryType">Type</label>
                    <select id="editCategoryType" required>
                        <option value="2" ${category.type === 2 ? 'selected' : ''}>Expense</option>
                        <option value="1" ${category.type === 1 ? 'selected' : ''}>Income</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="editCategoryColor">Color</label>
                    <div class="color-picker-group">
                        <input type="color" id="editCategoryColor" value="${category.color}">
                        <input type="text" id="editCategoryColorHex" value="${category.color}" maxlength="7">
                    </div>
                </div>
                <button type="submit" class="btn btn-primary">Update Category</button>
            </form>
        `;

        modal.classList.add('active');

        const colorPicker = document.getElementById('editCategoryColor');
        const colorHex = document.getElementById('editCategoryColorHex');

        colorPicker.addEventListener('input', (e) => {
            colorHex.value = e.target.value;
        });

        colorHex.addEventListener('input', (e) => {
            if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
                colorPicker.value = e.target.value;
            }
        });

        const form = document.getElementById('editCategoryForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.updateCategory(id);
        });
    }

    async updateCategory(id) {
        const name = document.getElementById('editCategoryName').value;
        const description = document.getElementById('editCategoryDescription').value;
        const type = parseInt(document.getElementById('editCategoryType').value);
        const color = document.getElementById('editCategoryColor').value;

        try {
            await api.updateCategory(id, {
                name,
                description,
                type,
                color
            });

            showNotification('Category updated successfully', 'success');
            closeModal();
            await this.loadCategories();

            // Reload transactions if category type changed
            if (window.transactionsManager) {
                await window.transactionsManager.loadTransactions();
            }
        } catch (error) {
            showNotification(error.message || 'Failed to update category', 'error');
        }
    }

    async deleteCategory(id) {
        if (!confirm('Are you sure you want to delete this category? This will also delete all associated transactions and budgets.')) {
            return;
        }

        try {
            await api.deleteCategory(id);
            showNotification('Category deleted successfully', 'success');
            await this.loadCategories();

            // Reload transactions and budgets
            if (window.transactionsManager) {
                await window.transactionsManager.loadTransactions();
            }
            if (window.budgetsManager) {
                await window.budgetsManager.loadBudgets();
            }
            if (window.dashboardManager) {
                await window.dashboardManager.loadDashboard();
            }
        } catch (error) {
            showNotification(error.message || 'Failed to delete category. It may have associated transactions or budgets.', 'error');
        }
    }
}
