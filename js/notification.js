/**
 * TaskFlow - Notification Manager
 * Handles both in-app and browser notifications
 */

class NotificationManager {
    constructor() {
        this.container = document.getElementById('notificationContainer');
        this.notifications = new Map();
        this.browserNotificationGranted = false;
        this.init();
    }

    /**
     * Initialize notification manager
     */
    init() {
        this.requestBrowserPermission();
    }

    /**
     * Request browser notification permission
     */
    requestBrowserPermission() {
        if ('Notification' in window) {
            if (Notification.permission === 'granted') {
                this.browserNotificationGranted = true;
            } else if (Notification.permission !== 'denied') {
                Notification.requestPermission().then(permission => {
                    if (permission === 'granted') {
                        this.browserNotificationGranted = true;
                    }
                });
            }
        }
    }

    /**
     * Show in-app notification
     * @param {string} message - The message to display
     * @param {string} type - Type: 'success', 'warning', 'danger', 'info'
     * @param {string} title - Optional title
     * @param {number} duration - Auto-dismiss duration in ms (0 = no auto-dismiss)
     */
    show(message, type = 'success', title = '', duration = CONFIG.NOTIFICATIONS.AUTO_DISMISS) {
        const id = Date.now().toString();
        const notification = this.createNotificationElement(id, message, type, title);
        
        this.container.appendChild(notification);
        this.notifications.set(id, notification);

        // Animate in
        setTimeout(() => notification.classList.add('show'), 10);

        // Auto dismiss
        if (duration > 0) {
            setTimeout(() => this.remove(id), duration);
        }

        return id;
    }

    /**
     * Create notification DOM element
     */
    createNotificationElement(id, message, type, title) {
        const div = document.createElement('div');
        div.className = `notification notification-${type}`;
        div.setAttribute('data-id', id);
        div.innerHTML = `
            <div class="notification-icon">${this.getIcon(type)}</div>
            <div class="notification-content">
                ${title ? `<div class="notification-title">${this.escapeHtml(title)}</div>` : ''}
                <div class="notification-message">${this.escapeHtml(message)}</div>
            </div>
        `;
        return div;
    }

    /**
     * Get icon for notification type
     */
    getIcon(type) {
        const icons = {
            success: '✅',
            warning: '⚠️',
            danger: '❌',
            info: 'ℹ️',
        };
        return icons[type] || icons.info;
    }

    /**
     * Remove notification
     */
    remove(id) {
        const notification = this.notifications.get(id);
        if (notification) {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
                this.notifications.delete(id);
            }, 300);
        }
    }

    /**
     * Show browser notification
     * @param {string} title - Notification title
     * @param {object} options - Notification options
     */
    showBrowserNotification(title, options = {}) {
        if (!this.browserNotificationGranted || !CONFIG.NOTIFICATIONS.ENABLED) {
            return;
        }

        const defaultOptions = {
            icon: '📝',
            badge: '📝',
            tag: 'taskflow',
            ...options,
        };

        try {
            new Notification(title, defaultOptions);
        } catch (error) {
            if (CONFIG.DEBUG) {
                console.error('Browser notification error:', error);
            }
        }
    }

    /**
     * Show task deadline reminder
     */
    showDeadlineReminder(taskTitle, minutesRemaining) {
        const message = minutesRemaining < 60 
            ? `"${taskTitle}" is due in ${minutesRemaining} minutes!`
            : `"${taskTitle}" is due very soon!`;

        this.show(
            message,
            'warning',
            '⏰ Deadline Reminder',
            CONFIG.NOTIFICATIONS.AUTO_DISMISS
        );

        // Browser notification
        this.showBrowserNotification('Task Deadline Alert', {
            body: message,
            tag: `deadline-${taskTitle}`,
        });
    }

    /**
     * Show overdue notification
     */
    showOverdueNotification(taskTitle, daysOverdue) {
        const message = `"${taskTitle}" is ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''} overdue!`;

        this.show(
            message,
            'danger',
            '⏰ Task Overdue',
            CONFIG.NOTIFICATIONS.AUTO_DISMISS
        );

        // Browser notification
        this.showBrowserNotification('Task Overdue', {
            body: message,
            tag: `overdue-${taskTitle}`,
        });
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Clear all notifications
     */
    clearAll() {
        this.notifications.forEach((notification, id) => {
            this.remove(id);
        });
    }
}

// Initialize global notification manager
const notificationManager = new NotificationManager();