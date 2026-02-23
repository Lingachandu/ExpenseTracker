/**
 * Authentication and session management layer for Flux.
 * Handles local credentials verification and active session tracking.
 * @namespace Auth
 */
window.Auth = {
    /**
     * Registers a new user account locally.
     * @param {string} username - The desired username.
     * @param {string} password - The desired password (plain text, will be hashed).
     * @returns {{success: boolean, message: string}} Result of the signup operation.
     */
    signup(username, password) {
        if (!username || !password) return { success: false, message: 'Username and password are required.' };

        const users = window.Storage.getUsers();
        if (users.find(u => u.username === username)) {
            return { success: false, message: 'Username already exists.' };
        }

        // Mock hashing using Base64 for client-side local demonstration
        const hashedPassword = btoa(password);

        users.push({ username, password: hashedPassword });
        window.Storage.saveUsers(users);

        return { success: true, message: 'Signup successful! Please login.' };
    },

    /**
     * Verifies credentials and sets up the user session.
     * @param {string} username - Input username.
     * @param {string} password - Input password (plain text).
     * @returns {{success: boolean, message?: string}} Result of the login operation.
     */
    login(username, password) {
        const users = window.Storage.getUsers();
        const user = users.find(u => u.username === username);

        if (!user || user.password !== btoa(password)) {
            return { success: false, message: 'Invalid username or password.' };
        }

        // Persist session to sessionStorage (cleared on tab close)
        sessionStorage.setItem('flux:session', username);
        return { success: true };
    },

    /**
     * Terminates the current user session and refreshes the application.
     */
    logout() {
        sessionStorage.removeItem('flux:session');
        window.location.reload();
    },

    /**
     * Retrieves the currently authenticated username from session storage.
     * @returns {string|null} The active username, or null if no session exists.
     */
    getSession() {
        return sessionStorage.getItem('flux:session');
    }
};
