class TodoApp {
  constructor() {
    this.storageKey = 'todo-app-tasks';
    this.tasks = this.loadTasks();
    this.currentFilter = 'all';
    this.editingId = null;

    this.form = document.querySelector('#todo-form');
    this.input = document.querySelector('#todo-input');
    this.addButton = document.querySelector('#add-button');
    this.list = document.querySelector('#todo-list');
    this.clearCompletedButton = document.querySelector('#clear-completed');
    this.filterButtons = document.querySelectorAll('.filter-button');
    this.itemsLeft = document.querySelector('#items-left');
    this.tasksTotal = document.querySelector('#tasks-total');

    this.bindEvents();
    this.updateInputState();
    this.render();
  }

  loadTasks() {
    const savedTasks = localStorage.getItem(this.storageKey);

    if (!savedTasks) {
      return [];
    }

    try {
      const parsedTasks = JSON.parse(savedTasks);

      if (!Array.isArray(parsedTasks)) {
        return [];
      }

      return parsedTasks.map(({ id, text, completed }) => ({
        id: String(id),
        text: String(text ?? '').trim(),
        completed: Boolean(completed),
      })).filter(({ text }) => text.length > 0);
    } catch {
      return [];
    }
  }

  saveTasks = () => {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  };

  bindEvents() {
    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      this.addTask();
    });

    this.input.addEventListener('input', () => {
      this.input.classList.remove('is-invalid');
      this.updateInputState();
    });

    this.filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        this.currentFilter = button.dataset.filter;
        this.render();
      });
    });

    this.clearCompletedButton.addEventListener('click', () => {
      this.tasks = this.tasks.filter(({ completed }) => !completed);
      this.saveTasks();
      this.render();
    });

    this.list.addEventListener('click', (event) => {
      const item = event.target.closest('.todo-item');

      if (!item) {
        return;
      }

      const { id } = item.dataset;

      if (event.target.classList.contains('todo-checkbox')) {
        this.toggleTask(id);
      }

      if (event.target.closest('.delete-button')) {
        this.deleteTask(id);
      }
    });

    this.list.addEventListener('dblclick', (event) => {
      const textElement = event.target.closest('.todo-text');

      if (!textElement) {
        return;
      }

      const item = textElement.closest('.todo-item');
      this.startEditing(item.dataset.id);
    });

    this.list.addEventListener('keydown', (event) => {
      if (!event.target.classList.contains('edit-input')) {
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        this.finishEditing(event.target.closest('.todo-item')?.dataset.id, event.target.value);
      }

      if (event.key === 'Escape') {
        this.cancelEditing();
      }
    });

    this.list.addEventListener('focusout', (event) => {
      if (!event.target.classList.contains('edit-input')) {
        return;
      }

      this.finishEditing(event.target.closest('.todo-item')?.dataset.id, event.target.value);
    });
  }

  updateInputState() {
    const trimmedValue = this.input.value.trim();
    this.addButton.disabled = trimmedValue.length === 0;
  }

  addTask() {
    const text = this.input.value.trim();

    if (!text) {
      this.input.classList.add('is-invalid');
      this.updateInputState();
      return;
    }

    const newTask = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      text,
      completed: false,
    };

    this.tasks = [...this.tasks, newTask];
    this.saveTasks();
    this.input.value = '';
    this.input.classList.remove('is-invalid');
    this.updateInputState();
    this.render();
    this.input.focus();
  }

  toggleTask(id) {
    this.tasks = this.tasks.map((task) => (
      task.id === id ? { ...task, completed: !task.completed } : task
    ));

    this.saveTasks();
    this.render();
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter((task) => task.id !== id);

    if (this.editingId === id) {
      this.editingId = null;
    }

    this.saveTasks();
    this.render();
  }

  startEditing(id) {
    this.editingId = id;
    this.render();

    const editInput = this.list.querySelector(`.todo-item[data-id="${CSS.escape(id)}"] .edit-input`);

    if (editInput) {
      editInput.focus();
      editInput.select();
    }
  }

  finishEditing(id, value = '') {
    if (!id || this.editingId !== id) {
      return;
    }

    const text = value.trim();

    if (!text) {
      this.deleteTask(id);
      return;
    }

    this.tasks = this.tasks.map((task) => (
      task.id === id ? { ...task, text } : task
    ));

    this.editingId = null;
    this.saveTasks();
    this.render();
  }

  cancelEditing() {
    this.editingId = null;
    this.render();
  }

  getFilteredTasks() {
    const filters = {
      all: () => true,
      active: ({ completed }) => !completed,
      completed: ({ completed }) => completed,
    };

    return this.tasks.filter(filters[this.currentFilter]);
  }

  updateSummary() {
    const activeCount = this.tasks.filter(({ completed }) => !completed).length;
    const taskWord = activeCount % 10 === 1 && activeCount % 100 !== 11 ? 'активная' : 'активных';

    this.itemsLeft.textContent = `${activeCount} ${taskWord}`;
    this.tasksTotal.textContent = `Всего задач: ${this.tasks.length}`;
    this.clearCompletedButton.disabled = !this.tasks.some(({ completed }) => completed);
  }

  render() {
    const filteredTasks = this.getFilteredTasks();
    this.list.innerHTML = '';

    this.filterButtons.forEach((button) => {
      button.classList.toggle('is-active', button.dataset.filter === this.currentFilter);
    });

    if (filteredTasks.length === 0) {
      const emptyState = document.createElement('li');
      emptyState.className = 'empty-state';
      emptyState.innerHTML = this.getEmptyStateMessage();
      this.list.appendChild(emptyState);
      this.updateSummary();
      return;
    }

    const fragment = document.createDocumentFragment();

    filteredTasks.forEach((task) => {
      const { id, text, completed } = task;
      const item = document.createElement('li');
      item.className = `todo-item ${completed ? 'is-completed' : ''}`.trim();
      item.dataset.id = id;

      const isEditing = this.editingId === id;

      item.innerHTML = `
        <label class="checkbox-wrapper" aria-label="Изменить статус задачи">
          <input class="todo-checkbox" type="checkbox" ${completed ? 'checked' : ''} />
        </label>
        <div class="todo-content">
          ${isEditing
            ? `<input class="edit-input" type="text" value="${this.escapeHtml(text)}" aria-label="Редактирование задачи" maxlength="200" />`
            : `<span class="todo-text" title="Двойной клик для редактирования">${this.escapeHtml(text)}</span>
               <span class="todo-meta">${completed ? 'Статус: выполнена' : 'Статус: активна'}</span>`}
        </div>
        <button class="delete-button" type="button" aria-label="Удалить задачу" title="Удалить задачу">×</button>
      `;

      fragment.appendChild(item);
    });

    this.list.appendChild(fragment);
    this.updateSummary();
  }

  getEmptyStateMessage() {
    const messages = {
      all: 'Список задач пуст. Добавьте первую задачу через поле выше.',
      active: 'Активных задач нет. Отличная работа!',
      completed: 'Выполненных задач пока нет.',
    };

    return messages[this.currentFilter] ?? messages.all;
  }

  escapeHtml(value) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return String(value).replace(/[&<>"']/g, (symbol) => map[symbol]);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new TodoApp();
});
