/**
 * TaskFlow - UI Manager
 * Handles all DOM rendering and event listeners
 */

class UIManager {
    constructor() {
        this.elements = {};
        this.cacheElements();
        this.setupEventListeners();
    }

    /**
     * Cache all important DOM elements
     */
    cacheElements() {
        this.elements = {
            // Input elements
            taskInput: document.getElementById('taskInput'),
            deadlineInput: document.getElementById('deadlineInput'),
            prioritySelect: document.getElementById('prioritySelect'),
            categorySelect: document.getElementById('categorySelect'),
            addBtn: document.getElementById('addBtn'),

            // Filter & Search
            filterBtns: document.querySelectorAll('.filter-btn'),
            searchInput: document.getElementById('searchInput'),
            sortSelect: document.getElementById('sortSelect'),

            // Container
            tasksContainer: document.getElementById('tasksContainer'),

            // Stats
            totalStats: document.getElementById('totalStats'),
            completedStats: document.getElementById('completedStats'),
            pendingStats: document.getElementById('pendingStats'),
            overdueStats: document.getElementById('overdueStats'),

            // Priority stats
            highCount: document.getElementById('highCount'),
            mediumCount: document.getElementById('mediumCount'),
            lowCount: document.getElementById('lowCount'),
            highPriorityBar: document.getElementById('highPriorityBar'),
            mediumPriorityBar: document.getElementById('mediumPriorityBar'),
            lowPriorityBar: document.getElementById('lowPriorityBar'),

            // Category stats
            categoryList: document.getElementById('categoryList'),

            // Buttons
            clearCompleted: document.getElementById('clearCompleted'),
            exportBtn: document.getElementById('exportBtn'),

            // Modal
            taskModal: document.getElementById('taskModal'),
            closeModal: document.querySelector('.close-modal'),
            modalBody: document.getElementById('modalBody'),
        };
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Add task
        this.elements.addBtn.addEventListener('click', () => this.handleAddTask());
        this.elements.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleAddTask();
        });

        // Filters
        this.elements.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleFilterChange(e.target.closest('.filter-btn'));
            });
        });

        // Search
        this.elements.searchInput.addEventListener('input', (e) => {
            taskManager.searchQuery = e.target.value;
            this.render();
        });

        // Sort
        this.elements.sortSelect.addEventListener('change', (e) => {
            taskManager.sortBy = e.target.value;
            this.render();
        });

        // Quick actions
        this.elements.clearCompleted.addEventListener('click', () => this.handleClearCompleted());
        this.elements.exportBtn.addEventListener('click', () => this.handleExport());

        // Modal
        this.elements.closeModal.addEventListener('click', () => this.closeTaskModal());
        this.elements.taskModal.addEventListener('click', (e) => {
            if (e.target === this.elements.taskModal) this.closeTaskModal();
        });

        // Time display
        this.updateCurrentTime();
        setInterval(() => this.updateCurrentTime(), 60000);
    }

    /**
     * Update current time display
     */
    updateCurrentTime() {
        const timeEl = document.getElementById('currentTime');
        const now = new Date();
        timeEl.textContent = now.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    }

    /**
     * Handle add task
     */
    handleAddTask() {
        const taskData = {
            title: this.elements.taskInput.value,
            deadline: this.elements.deadlineInput.value,
            priority: this.elements.prioritySelect.value,
            category: this.elements.categorySelect.value,
        };

        if (taskManager.addTask(taskData)) {
            notificationManager.show('Task added successfully!', 'success', '✅ Success');
            this.clearForm();
            this.render();
        }
    }

    /**
     * Clear form inputs
     */
    clearForm() {
        this.elements.taskInput.value = '';
        this.elements.deadlineInput.value = '';
        this.elements.prioritySelect.value = 'medium';
        this.elements.categorySelect.value = 'personal';
        this.elements.taskInput.focus();
    }

    /**
     * Handle filter change
     */
    handleFilterChange(btn) {
        this.elements.filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        taskManager.currentFilter = btn.dataset.filter;
        this.render();
    }

    /**
     * Handle clear completed tasks
     */
    handleClearCompleted() {
        if (taskManager.tasks.filter(t => t.completed).length === 0) {
            notificationManager.show('No completed tasks to clear', 'info');
            return;
        }

        if (confirm('Are you sure you want to delete all completed tasks?')) {
            const cleared = taskManager.clearCompleted();
            notificationManager.show(
                `${cleared} completed task${cleared !== 1 ? 's' : ''} cleared`,
                'success'
            );
            this.render();
        }
    }

    /**
     * Handle export
     */
    handleExport() {
        const data = taskManager.exportTasks();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        notificationManager.show('Tasks exported successfully!', 'success');
    }

    /**
     * Main render function
     */
    render() {
        this.renderTasks();
        this.updateStats();
        this.updatePriorityStats();
        this.updateCategoryStats();
    }

    /**
     * Render tasks list
     */
    renderTasks() {
        const filtered = taskManager.getFilteredTasks();

        if (filtered.length === 0) {
            this.elements.tasksContainer.innerHTML = `
                <div class="empty-state">
                    <span class="empty-icon">📋</span>
                    <div class="empty-title">No tasks to show</div>
                    <div class="empty-text">
                        ${taskManager.searchQuery ? 'No matching tasks found' : 'Add a task to get started'}
                    </div>
                </div>
            `;
            return;
        }

        this.elements.tasksContainer.innerHTML = filtered.map(task => this.createTaskHTML(task)).join('');

        // Attach event listeners to task items
        this.attachTaskListeners();
    }

    /**
     * Create task HTML
     */
    createTaskHTML(task) {
        const status = taskManager.getDeadlineStatus(task.deadline);
        const timeRemaining = taskManager.getTimeRemaining(task.deadline);

        return `
            <div class="task-item ${task.completed ? 'completed' : ''} ${task.priority}-priority">
                <input
                    type="checkbox"
                    class="task-checkbox"
                    data-task-id="${task.id}"
                    ${task.completed ? 'checked' : ''}
                    onchange="uiManager.handleToggleTask(this, ${task.id})"
                >
                <div class="task-content">
                    <div class="task-header">
                        <div class="task-text">${this.escapeHtml(task.title)}</div>
                    </div>
                    <div class="task-meta">
                        <div class="meta-item">
                            ⏰ ${timeRemaining}
                        </div>
                        <span class="badge badge-priority ${task.priority}">
                            ${CONFIG.PRIORITIES[task.priority].emoji} ${task.priority}
                        </span>
                        <span class="badge badge-category">
                            ${CONFIG.CATEGORIES[task.category].label}
                        </span>
                        ${!task.completed ? `<span class="badge-status ${status}">
                            ${status === 'overdue' ? '⚠️ overdue' : status === 'due-soon' ? '🔔 due soon' : '📅 upcoming'}
                        </span>` : '<span class="badge-status">✅ completed</span>'}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="action-btn edit" data-task-id="${task.id}" title="View details">
                        👁️
                    </button>
                    <button class="action-btn delete" data-task-id="${task.id}" title="Delete">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Attach task event listeners
     */
    attachTaskListeners() {
        // Delete buttons
        document.querySelectorAll('.action-btn.delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = parseInt(e.currentTarget.dataset.taskId);
                this.handleDeleteTask(taskId);
            });
        });

        // Edit/View buttons
        document.querySelectorAll('.action-btn.edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = parseInt(e.currentTarget.dataset.taskId);
                this.showTaskDetails(taskId);
            });
        });
    }

    /**
     * Handle toggle task completion
     */
    handleToggleTask(checkbox, taskId) {
        const completed = taskManager.toggleTask(taskId);
        if (completed) {
            notificationManager.show('Task completed! 🎉', 'success');
        }
        this.render();
    }

    /**
     * Handle delete task
     */
    handleDeleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            if (taskManager.deleteTask(taskId)) {
                notificationManager.show('Task deleted', 'danger');
                this.render();
            }
        }
    }

    /**
     * Show task details modal
     */
    showTaskDetails(taskId) {
        const task = taskManager.tasks.find(t => t.id === taskId);
        if (!task) return;

        const deadline = new Date(task.deadline);
        const created = new Date(task.createdAt);

        this.elements.modalBody.innerHTML = `
            <h2>${this.escapeHtml(task.title)}</h2>
            <div style="margin-top: 20px; line-height: 1.8;">
                <p><strong>Category:</strong> ${CONFIG.CATEGORIES[task.category].label}</p>
                <p><strong>Priority:</strong> ${CONFIG.PRIORITIES[task.priority].label}</p>
                <p><strong>Deadline:</strong> ${taskManager.formatDeadline(task.deadline)}</p>
                <p><strong>Time Remaining:</strong> ${taskManager.getTimeRemaining(task.deadline)}</p>
                <p><strong>Created:</strong> ${created.toLocaleString()}</p>
                <p><strong>Status:</strong> ${task.completed ? '✅ Completed' : '⏳ Pending'}</p>
                ${task.description ? `<p><strong>Description:</strong> ${this.escapeHtml(task.description)}</p>` : ''}
            </div>
        `;

        this.elements.taskModal.style.display = 'block';
    }

    /**
     * Close task modal
     */
    closeTaskModal() {
        this.elements.taskModal.style.display = 'none';
    }

    /**
     * Update statistics
     */
    updateStats() {
        const stats = taskManager.getStats();

        this.elements.totalStats.textContent = stats.total;
        this.elements.completedStats.textContent = stats.completed;
        this.elements.pendingStats.textContent = stats.pending;
        this.elements.overdueStats.textContent = stats.overdue;
    }

    /**
     * Update priority statistics
     */
    updatePriorityStats() {
        const stats = taskManager.getStats();
        const total = stats.total || 1;

        const high = stats.priorityCounts.high;
        const medium = stats.priorityCounts.medium;
        const low = stats.priorityCounts.low;

        this.elements.highCount.textContent = high;
        this.elements.mediumCount.textContent = medium;
        this.elements.lowCount.textContent = low;

        this.elements.highPriorityBar.style.width = `${(high / total) * 100}%`;
        this.elements.mediumPriorityBar.style.width = `${(medium / total) * 100}%`;
        this.elements.lowPriorityBar.style.width = `${(low / total) * 100}%`;
    }

    /**
     * Update category statistics
     */
    updateCategoryStats() {
        const stats = taskManager.getStats();

        Object.keys(CONFIG.CATEGORIES).forEach(category => {
            const el = document.querySelector(`[data-category="${category}"]`);
            if (el) {
                el.textContent = stats.categoryCounts[category];
            }
        });
    }

    /**
     * Escape HTML
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize global UI manager
const uiManager = new UIManager();