// Authentication handling
class AuthManager {
    constructor() {
        this.authContainer = document.getElementById('authContainer');
        this.appContainer = document.getElementById('appContainer');
        this.loginForm = document.getElementById('loginForm');
        this.registerForm = document.getElementById('registerForm');
        this.loginFormElement = document.getElementById('loginFormElement');
        this.registerFormElement = document.getElementById('registerFormElement');
        this.showRegisterBtn = document.getElementById('showRegister');
        this.showLoginBtn = document.getElementById('showLogin');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.userNameDisplay = document.getElementById('userName');

        this.init();
    }

    init() {
        // Check if user is already logged in
        this.checkAuth();

        // Event listeners
        this.loginFormElement.addEventListener('submit', (e) => this.handleLogin(e));
        this.registerFormElement.addEventListener('submit', (e) => this.handleRegister(e));
        this.showRegisterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterForm();
        });
        this.showLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginForm();
        });
        this.logoutBtn.addEventListener('click', () => this.handleLogout());
    }

    checkAuth() {
        const token = api.getToken();
        if (token) {
            this.showApp();
        } else {
            this.showAuth();
        }
    }

    showAuth() {
        this.authContainer.style.display = 'flex';
        this.appContainer.style.display = 'none';
    }

    showApp() {
        this.authContainer.style.display = 'none';
        this.appContainer.style.display = 'flex';

        const userData = api.getUserData();
        if (userData) {
            this.userNameDisplay.textContent = userData.name || userData.email;
        }

        // Load initial data
        if (window.app) {
            window.app.loadAllData();
        }
    }

    showLoginForm() {
        this.loginForm.style.display = 'block';
        this.registerForm.style.display = 'none';
    }

    showRegisterForm() {
        this.loginForm.style.display = 'none';
        this.registerForm.style.display = 'block';
    }

    async handleLogin(e) {
        e.preventDefault();

        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await api.login(email, password);

            api.setToken(response.token);
            api.setUserData({
                email: email,
                name: response.name || email
            });

            showNotification('Login successful!', 'success');
            this.showApp();
            this.loginFormElement.reset();
        } catch (error) {
            showNotification(error.message || 'Login failed. Please check your credentials.', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();

        const firstName = document.getElementById('registerFirstName').value;
        const lastName = document.getElementById('registerLastName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;

        if (password.length < 6) {
            showNotification('Password must be at least 6 characters long', 'error');
            return;
        }

        try {
            const response = await api.register(firstName, lastName, email, password);

            api.setToken(response.token);
            api.setUserData({
                email: email,
                name: `${firstName} ${lastName}`
            });

            showNotification('Registration successful!', 'success');
            this.showApp();
            this.registerFormElement.reset();
        } catch (error) {
            showNotification(error.message || 'Registration failed. Please try again.', 'error');
        }
    }

    handleLogout() {
        api.removeToken();
        api.removeUserData();
        showNotification('Logged out successfully', 'info');
        this.showAuth();
        this.showLoginForm();
    }
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} active`;

    setTimeout(() => {
        notification.classList.remove('active');
    }, 3000);
}

// Initialize auth manager when DOM is loaded
let authManager;
document.addEventListener('DOMContentLoaded', () => {
    authManager = new AuthManager();
});
