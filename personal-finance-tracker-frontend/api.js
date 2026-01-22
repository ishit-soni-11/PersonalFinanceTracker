// API Configuration
const API_BASE_URL = 'http://localhost:5059/api';

// API Service
class ApiService {
    constructor() {
        this.baseUrl = API_BASE_URL;
    }

    getToken() {
        return localStorage.getItem('token');
    }

    setToken(token) {
        localStorage.setItem('token', token);
    }

    removeToken() {
        localStorage.removeItem('token');
    }

    getUserData() {
        const userData = localStorage.getItem('userData');
        return userData ? JSON.parse(userData) : null;
    }

    setUserData(userData) {
        localStorage.setItem('userData', JSON.stringify(userData));
    }

    removeUserData() {
        localStorage.removeItem('userData');
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const token = this.getToken();

        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers,
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.title || 'An error occurred');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Auth endpoints
    async login(email, password) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
        return data;
    }

    async register(firstName, lastName, email, password) {
        const data = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ firstName, lastName, email, password }),
        });
        return data;
    }

    // Transactions endpoints
    async getTransactions() {
        return await this.request('/transactions');
    }

    async getTransaction(id) {
        return await this.request(`/transactions/${id}`);
    }

    async createTransaction(transaction) {
        return await this.request('/transactions', {
            method: 'POST',
            body: JSON.stringify(transaction),
        });
    }

    async updateTransaction(id, transaction) {
        return await this.request(`/transactions/${id}`, {
            method: 'PUT',
            body: JSON.stringify(transaction),
        });
    }

    async deleteTransaction(id) {
        return await this.request(`/transactions/${id}`, {
            method: 'DELETE',
        });
    }

    // Categories endpoints
    async getCategories() {
        return await this.request('/categories');
    }

    async getCategory(id) {
        return await this.request(`/categories/${id}`);
    }

    async createCategory(category) {
        return await this.request('/categories', {
            method: 'POST',
            body: JSON.stringify(category),
        });
    }

    async updateCategory(id, category) {
        return await this.request(`/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(category),
        });
    }

    async deleteCategory(id) {
        return await this.request(`/categories/${id}`, {
            method: 'DELETE',
        });
    }

    // Budgets endpoints
    async getBudgets() {
        return await this.request('/budgets');
    }

    async getBudget(id) {
        return await this.request(`/budgets/${id}`);
    }

    async createBudget(budget) {
        return await this.request('/budgets', {
            method: 'POST',
            body: JSON.stringify(budget),
        });
    }

    async updateBudget(id, budget) {
        return await this.request(`/budgets/${id}`, {
            method: 'PUT',
            body: JSON.stringify(budget),
        });
    }

    async deleteBudget(id) {
        return await this.request(`/budgets/${id}`, {
            method: 'DELETE',
        });
    }
}

// Create global API instance
const api = new ApiService();
