/**
 * TaskFlow - Configuration
 * Central configuration for the application
 */

const CONFIG = {
    // Application Settings
    APP_NAME: 'TaskFlow',
    VERSION: '1.0.0',
    STORAGE_KEY: 'taskflow_tasks',
    NOTIFICATION_KEY: 'taskflow_notifications',

    // Notification Settings
    NOTIFICATIONS: {
        ENABLED: true,
        CHECK_INTERVAL: 60000, // Check every minute
        REMIND_BEFORE_1_HOUR: true,
        REMIND_BEFORE_5_MINS: true,
        BROWSER_NOTIFICATION: true,
        AUTO_DISMISS: 3000, // milliseconds
    },

    // Task Settings
    TASK: {
        MAX_TITLE_LENGTH: 200,
        MAX_DESCRIPTION_LENGTH: 1000,
        DEFAULT_PRIORITY: 'medium',
        DEFAULT_CATEGORY: 'personal',
    },

    // Priority Levels
    PRIORITIES: {
        high: { label: 'High', value: 'high', emoji: '🔴' },
        medium: { label: 'Medium', value: 'medium', emoji: '🟡' },
        low: { label: 'Low', value: 'low', emoji: '🟢' },
    },

    // Categories
    CATEGORIES: {
        work: { label: 'Work', value: 'work', color: '#3b82f6' },
        personal: { label: 'Personal', value: 'personal', color: '#8b5cf6' },
        shopping: { label: 'Shopping', value: 'shopping', color: '#ec4899' },
        health: { label: 'Health', value: 'health', color: '#06b6d4' },
        other: { label: 'Other', value: 'other', color: '#6b7280' },
    },

    // Filter Types
    FILTERS: {
        all: 'all',
        pending: 'pending',
        completed: 'completed',
        overdue: 'overdue',
        high: 'high',
    },

    // Sort Options
    SORT_OPTIONS: {
        deadline: 'deadline',
        priority: 'priority',
        created: 'created',
        title: 'title',
    },

    // Date/Time Formats
    DATE_FORMAT: {
        DATE: 'MMM DD, YYYY',
        TIME: 'HH:mm',
        DATETIME: 'MMM DD, YYYY HH:mm',
    },

    // API Endpoints (for future backend integration)
    API: {
        BASE_URL: 'https://api.example.com/v1',
        ENDPOINTS: {
            TASKS: '/tasks',
            NOTIFICATIONS: '/notifications',
        },
    },

    // Feature Flags
    FEATURES: {
        RECURRING_TASKS: false,
        TASK_CATEGORIES: true,
        TASK_PRIORITY: true,
        NOTIFICATIONS: true,
        EXPORT_IMPORT: true,
        DARK_MODE: false,
    },

    // Debug Mode
    DEBUG: false,
};

// Log initialization
if (CONFIG.DEBUG) {
    console.log('TaskFlow Configuration Loaded', CONFIG);
}