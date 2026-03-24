/**
 * TaskFlow - Storage Manager
 * Handles all localStorage operations with error handling
 */

class StorageManager {
    constructor() {
        this.prefix = 'taskflow_';
        this.isAvailable = this.checkAvailability();
    }

    /**
     * Check if localStorage is available
     */
    checkAvailability() {
        try {
            const test = '__test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            console.warn('LocalStorage not available:', error);
            return false;
        }
    }

    /**
     * Get key with prefix
     */
    getKey(key) {
        return `${this.prefix}${key}`;
    }

    /**
     * Save data to localStorage
     * @param {string} key - Storage key
     * @param {*} value - Value to store
     * @returns {boolean} - Success status
     */
    set(key, value) {
        try {
            if (!this.isAvailable) {
                return false;
            }

            const storageKey = this.getKey(key);
            const serialized = JSON.stringify({
                data: value,
                timestamp: Date.now(),
                version: CONFIG.VERSION,
            });

            localStorage.setItem(storageKey, serialized);
            return true;
        } catch (error) {
            console.error('Storage set error:', error);
            return false;
        }
    }

    /**
     * Get data from localStorage
     * @param {string} key - Storage key
     * @param {*} defaultValue - Default value if not found
     * @returns {*} - Retrieved value or default
     */
    get(key, defaultValue = null) {
        try {
            if (!this.isAvailable) {
                return defaultValue;
            }

            const storageKey = this.getKey(key);
            const item = localStorage.getItem(storageKey);

            if (!item) {
                return defaultValue;
            }

            const parsed = JSON.parse(item);
            return parsed.data || defaultValue;
        } catch (error) {
            console.error('Storage get error:', error);
            return defaultValue;
        }
    }

    /**
     * Remove data from localStorage
     * @param {string} key - Storage key
     * @returns {boolean} - Success status
     */
    remove(key) {
        try {
            if (!this.isAvailable) {
                return false;
            }

            const storageKey = this.getKey(key);
            localStorage.removeItem(storageKey);
            return true;
        } catch (error) {
            console.error('Storage remove error:', error);
            return false;
        }
    }

    /**
     * Clear all application data
     * @returns {boolean} - Success status
     */
    clear() {
        try {
            if (!this.isAvailable) {
                return false;
            }

            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    localStorage.removeItem(key);
                }
            });
            return true;
        } catch (error) {
            console.error('Storage clear error:', error);
            return false;
        }
    }

    /**
     * Get all keys
     */
    keys() {
        try {
            const keys = Object.keys(localStorage);
            return keys.filter(key => key.startsWith(this.prefix))
                .map(key => key.replace(this.prefix, ''));
        } catch (error) {
            console.error('Storage keys error:', error);
            return [];
        }
    }

    /**
     * Get storage size info
     */
    getSize() {
        let size = 0;
        try {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    size += localStorage.getItem(key).length;
                }
            });
        } catch (error) {
            console.error('Storage size error:', error);
        }
        return size;
    }

    /**
     * Export all data as JSON
     */
    export() {
        try {
            const keys = this.keys();
            const data = {};
            keys.forEach(key => {
                data[key] = this.get(key);
            });
            return JSON.stringify(data, null, 2);
        } catch (error) {
            console.error('Storage export error:', error);
            return null;
        }
    }

    /**
     * Import data from JSON
     */
    import(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            Object.entries(data).forEach(([key, value]) => {
                this.set(key, value);
            });
            return true;
        } catch (error) {
            console.error('Storage import error:', error);
            return false;
        }
    }
}

// Initialize global storage manager
const storageManager = new StorageManager();