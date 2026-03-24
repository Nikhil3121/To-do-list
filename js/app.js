/**
 * TaskFlow - Main Application File
 * Application initialization and setup
 */

class TaskFlowApp {
    constructor() {
        this.version = CONFIG.VERSION;
        this.initialized = false;
    }

    /**
     * Initialize application
     */
    init() {
        try {
            this.log('Initializing TaskFlow v' + this.version);

            // Check prerequisites
            this.checkBrowser();
            this.checkStorage();

            // Initialize managers (already done globally)
            // - notificationManager
            // - storageManager
            // - taskManager
            // - uiManager

            // Perform initial render
            uiManager.render();

            // Setup periodic tasks
            this.setupPeriodicTasks();

            // Log success
            this.log('TaskFlow initialized successfully');
            this.initialized = true;
        } catch (error) {
            this.error('Initialization failed:', error);
            notificationManager.show(
                'Failed to initialize app. Please refresh the page.',
                'danger',
                'Initialization Error'
            );
        }
    }

    /**
     * Check browser compatibility
     */
    checkBrowser() {
        const requirements = {
            localStorage: typeof Storage !== 'undefined',
            fetch: typeof fetch !== 'undefined',
            promises: typeof Promise !== 'undefined',
        };

        const missing = Object.entries(requirements)
            .filter(([, supported]) => !supported)
            .map(([feature]) => feature);

        if (missing.length > 0) {
            throw new Error(`Browser missing required features: ${missing.join(', ')}`);
        }

        this.log('Browser compatibility check: PASSED');
    }

    /**
     * Check storage availability
     */
    checkStorage() {
        if (!storageManager.isAvailable) {
            this.warn('LocalStorage not available - data persistence disabled');
            notificationManager.show(
                'LocalStorage is not available. Data will not persist after refresh.',
                'warning',
                'Storage Warning'
            );
        } else {
            this.log('Storage check: OK');
        }
    }

    /**
     * Setup periodic background tasks
     */
    setupPeriodicTasks() {
        // Update UI every 5 seconds for time displays
        setInterval(() => {
            uiManager.render();
        }, 5000);

        // Clean up old notification flags weekly
        setInterval(() => {
            this.cleanupOldTasks();
        }, 7 * 24 * 60 * 60 * 1000);
    }

    /**
     * Cleanup completed tasks older than 30 days
     */
    cleanupOldTasks() {
        const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
        const before = taskManager.tasks.length;

        taskManager.tasks = taskManager.tasks.filter(task => {
            // Keep uncompleted tasks
            if (!task.completed) return true;
            // Keep recent completed tasks
            if (task.updatedAt > thirtyDaysAgo) return true;
            // Remove old completed tasks
            return false;
        });

        if (before !== taskManager.tasks.length) {
            taskManager.saveTasks();
            this.log(`Cleaned up ${before - taskManager.tasks.length} old tasks`);
        }
    }

    /**
     * Export app data for backup
     */
    exportData() {
        const data = {
            version: this.version,
            exportedAt: new Date().toISOString(),
            tasks: taskManager.getAllTasks(),
        };

        return JSON.stringify(data, null, 2);
    }

    /**
     * Import app data from backup
     */
    importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);

            if (!data.tasks || !Array.isArray(data.tasks)) {
                throw new Error('Invalid backup format');
            }

            taskManager.tasks = data.tasks;
            taskManager.saveTasks();
            uiManager.render();

            this.log('Data imported successfully');
            return true;
        } catch (error) {
            this.error('Import failed:', error);
            return false;
        }
    }

    /**
     * Reset application to default state
     */
    reset() {
        if (confirm(
            'Are you sure? This will delete ALL tasks and cannot be undone.'
        )) {
            if (confirm('This is your last warning. Continue?')) {
                taskManager.tasks = [];
                taskManager.saveTasks();
                storageManager.clear();
                uiManager.render();
                notificationManager.show('Application reset complete', 'info');
                this.log('Application reset');
            }
        }
    }

    /**
     * Logging utility
     */
    log(...args) {
        if (CONFIG.DEBUG) {
            console.log('[TaskFlow]', ...args);
        }
    }

    /**
     * Error logging
     */
    error(...args) {
        console.error('[TaskFlow Error]', ...args);
    }

    /**
     * Warning logging
     */
    warn(...args) {
        console.warn('[TaskFlow Warning]', ...args);
    }

    /**
     * Get app info
     */
    getInfo() {
        return {
            version: this.version,
            initialized: this.initialized,
            storageAvailable: storageManager.isAvailable,
            totalTasks: taskManager.tasks.length,
            stats: taskManager.getStats(),
        };
    }
}

// Create global app instance
const app = new TaskFlowApp();

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    // Save any pending changes
    taskManager.saveTasks();
});

// Expose app globally for debugging
window.TaskFlowApp = app;
window.taskManager = taskManager;
window.uiManager = uiManager;
window.notificationManager = notificationManager;
window.storageManager = storageManager;

if (CONFIG.DEBUG) {
    console.log('TaskFlow DEBUG MODE - Global objects available:', {
        app,
        taskManager,
        uiManager,
        notificationManager,
        storageManager,
    });
}