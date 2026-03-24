/**
 * TaskFlow - Task Manager
 * Core business logic for task management
 */

class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.sortBy = 'deadline';
        this.init();
    }

    /**
     * Initialize task manager
     */
    init() {
        this.loadTasks();
        this.setupNotificationChecks();
        if (CONFIG.DEBUG) {
            console.log('TaskManager initialized with', this.tasks.length, 'tasks');
        }
    }

    /**
     * Load tasks from storage
     */
    loadTasks() {
        const saved = storageManager.get('tasks', []);
        this.tasks = Array.isArray(saved) ? saved : [];
    }

    /**
     * Save tasks to storage
     */
    saveTasks() {
        storageManager.set('tasks', this.tasks);
    }

    /**
     * Add new task
     * @param {object} taskData - Task data
     * @returns {object|null} - Created task or null if failed
     */
    addTask(taskData) {
        // Validation
        if (!taskData.title || !taskData.title.trim()) {
            notificationManager.show('Task title is required', 'warning', 'Validation Error');
            return null;
        }

        if (!taskData.deadline) {
            notificationManager.show('Task deadline is required', 'warning', 'Validation Error');
            return null;
        }

        const deadline = new Date(taskData.deadline);
        const now = new Date();

        if (deadline <= now) {
            notificationManager.show('Deadline must be in the future', 'warning', 'Validation Error');
            return null;
        }

        if (taskData.title.length > CONFIG.TASK.MAX_TITLE_LENGTH) {
            notificationManager.show(
                `Task title cannot exceed ${CONFIG.TASK.MAX_TITLE_LENGTH} characters`,
                'warning',
                'Validation Error'
            );
            return null;
        }

        // Create task
        const task = {
            id: Date.now(),
            title: taskData.title.trim(),
            description: taskData.description ? taskData.description.trim() : '',
            deadline: deadline.getTime(),
            priority: taskData.priority || CONFIG.TASK.DEFAULT_PRIORITY,
            category: taskData.category || CONFIG.TASK.DEFAULT_CATEGORY,
            completed: false,
            createdAt: now.getTime(),
            updatedAt: now.getTime(),
            notified: {
                oneHour: false,
                fiveMin: false,
                overdue: false,
            },
        };

        this.tasks.push(task);
        this.saveTasks();

        if (CONFIG.DEBUG) {
            console.log('Task added:', task);
        }

        return task;
    }

    /**
     * Update task
     * @param {number} id - Task ID
     * @param {object} updates - Updates to apply
     * @returns {object|null} - Updated task or null if not found
     */
    updateTask(id, updates) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return null;

        Object.assign(task, updates, { updatedAt: Date.now() });
        this.saveTasks();

        if (CONFIG.DEBUG) {
            console.log('Task updated:', task);
        }

        return task;
    }

    /**
     * Delete task
     * @param {number} id - Task ID
     * @returns {boolean} - Success status
     */
    deleteTask(id) {
        const index = this.tasks.findIndex(t => t.id === id);
        if (index === -1) return false;

        const deleted = this.tasks.splice(index, 1)[0];
        this.saveTasks();

        if (CONFIG.DEBUG) {
            console.log('Task deleted:', deleted);
        }

        return true;
    }

    /**
     * Toggle task completion
     * @param {number} id - Task ID
     * @returns {boolean} - New completion status
     */
    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return false;

        task.completed = !task.completed;
        task.updatedAt = Date.now();
        this.saveTasks();

        return task.completed;
    }

    /**
     * Get all tasks
     */
    getAllTasks() {
        return [...this.tasks];
    }

    /**
     * Get filtered tasks based on current filter
     */
    getFilteredTasks() {
        let filtered = this.tasks;
        const now = Date.now();

        // Apply filter
        switch (this.currentFilter) {
            case 'pending':
                filtered = filtered.filter(t => !t.completed);
                break;
            case 'completed':
                filtered = filtered.filter(t => t.completed);
                break;
            case 'overdue':
                filtered = filtered.filter(t => !t.completed && t.deadline < now);
                break;
            case 'high':
                filtered = filtered.filter(t => t.priority === 'high' && !t.completed);
                break;
        }

        // Apply search
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(t =>
                t.title.toLowerCase().includes(query) ||
                t.description.toLowerCase().includes(query) ||
                t.category.toLowerCase().includes(query)
            );
        }

        // Apply sort
        filtered = this.sortTasks(filtered);

        return filtered;
    }

    /**
     * Sort tasks
     */
    sortTasks(tasks) {
        const sorted = [...tasks];

        switch (this.sortBy) {
            case 'deadline':
                sorted.sort((a, b) => a.deadline - b.deadline);
                break;
            case 'priority':
                const priorityOrder = { high: 0, medium: 1, low: 2 };
                sorted.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
                break;
            case 'created':
                sorted.sort((a, b) => b.createdAt - a.createdAt);
                break;
            case 'title':
                sorted.sort((a, b) => a.title.localeCompare(b.title));
                break;
        }

        return sorted;
    }

    /**
     * Get task statistics
     */
    getStats() {
        const now = Date.now();
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = this.tasks.filter(t => !t.completed).length;
        const overdue = this.tasks.filter(t => !t.completed && t.deadline < now).length;

        const priorityCounts = {
            high: this.tasks.filter(t => t.priority === 'high').length,
            medium: this.tasks.filter(t => t.priority === 'medium').length,
            low: this.tasks.filter(t => t.priority === 'low').length,
        };

        const categoryCounts = {};
        Object.keys(CONFIG.CATEGORIES).forEach(category => {
            categoryCounts[category] = this.tasks.filter(t => t.category === category).length;
        });

        return {
            total,
            completed,
            pending,
            overdue,
            completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
            priorityCounts,
            categoryCounts,
        };
    }

    /**
     * Get task deadline status
     */
    getDeadlineStatus(deadline) {
        const now = Date.now();
        const diffMs = deadline - now;
        const diffMins = Math.floor(diffMs / (1000 * 60));

        if (diffMs < 0) return 'overdue';
        if (diffMins <= 60) return 'due-soon';
        return 'upcoming';
    }

    /**
     * Get time remaining text
     */
    getTimeRemaining(deadline) {
        const now = Date.now();
        const diffMs = deadline - now;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMs < 0) {
            const absDay = Math.abs(diffDays);
            return `Overdue by ${absDay} day${absDay !== 1 ? 's' : ''}`;
        }

        if (diffMins < 1) return 'Due now!';
        if (diffMins < 60) return `Due in ${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
        if (diffHours < 24) return `Due in ${diffHours}h`;
        return `Due in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
    }

    /**
     * Format deadline date
     */
    formatDeadline(deadline) {
        const date = new Date(deadline);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    /**
     * Setup notification checks
     */
    setupNotificationChecks() {
        if (!CONFIG.NOTIFICATIONS.ENABLED) return;

        // Check every minute
        setInterval(() => this.checkDeadlines(), CONFIG.NOTIFICATIONS.CHECK_INTERVAL);

        // Initial check
        this.checkDeadlines();
    }

    /**
     * Check and notify about upcoming deadlines
     */
    checkDeadlines() {
        const now = Date.now();

        this.tasks.forEach(task => {
            if (task.completed) return;

            const diffMs = task.deadline - now;
            const diffMins = Math.floor(diffMs / (1000 * 60));

            // 1 hour reminder
            if (CONFIG.NOTIFICATIONS.REMIND_BEFORE_1_HOUR &&
                diffMins <= 60 && diffMins > 59 &&
                !task.notified.oneHour) {
                notificationManager.showDeadlineReminder(task.title, diffMins);
                task.notified.oneHour = true;
                this.saveTasks();
            }

            // 5 minute reminder
            if (CONFIG.NOTIFICATIONS.REMIND_BEFORE_5_MINS &&
                diffMins <= 5 && diffMins > 4 &&
                !task.notified.fiveMin) {
                notificationManager.showDeadlineReminder(task.title, diffMins);
                task.notified.fiveMin = true;
                this.saveTasks();
            }

            // Overdue notification
            if (diffMs < 0 && !task.notified.overdue) {
                const daysOverdue = Math.ceil(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
                notificationManager.showOverdueNotification(task.title, daysOverdue);
                task.notified.overdue = true;
                this.saveTasks();
            }
        });
    }

    /**
     * Clear completed tasks
     */
    clearCompleted() {
        const initialCount = this.tasks.length;
        this.tasks = this.tasks.filter(t => !t.completed);
        this.saveTasks();

        const clearedCount = initialCount - this.tasks.length;
        return clearedCount;
    }

    /**
     * Export tasks as JSON
     */
    exportTasks() {
        return JSON.stringify(this.tasks, null, 2);
    }

    /**
     * Import tasks from JSON
     */
    importTasks(jsonString) {
        try {
            const imported = JSON.parse(jsonString);
            if (!Array.isArray(imported)) {
                throw new Error('Invalid task format');
            }

            this.tasks = imported;
            this.saveTasks();
            return true;
        } catch (error) {
            console.error('Import error:', error);
            return false;
        }
    }
}

// Initialize global task manager
const taskManager = new TaskManager();