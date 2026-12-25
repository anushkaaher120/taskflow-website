const STORAGE_KEY = "taskflow_tasks_v1";
const THEME_KEY = "taskflow_theme_v1";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const priorityInput = document.getElementById("priorityInput");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const toast = document.getElementById("toast");

let tasks = loadTasks();
let currentFilter = "all";
let toastTimer;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Saved tasks could not be read.", error);
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll("[data-filter]").forEach(button => {
    button.classList.toggle("active", button.classList.contains("nav-item") && button.dataset.filter === filter);
    button.classList.toggle("selected", button.classList.contains("filter-pill") && button.dataset.filter === filter);
  });
  renderTasks();
}

function renderTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const visibleTasks = tasks.filter(task => {
    const matchesFilter = currentFilter === "all" ||
      (currentFilter === "active" && !task.completed) ||
      (currentFilter === "completed" && task.completed);
    return matchesFilter && task.title.toLowerCase().includes(query);
  });

  taskList.innerHTML = visibleTasks.map(task => `
    <article class="task-row ${task.completed ? "done" : ""}" data-id="${task.id}">
      <button class="task-check" data-action="toggle" aria-label="${task.completed ? "Mark as in progress" : "Mark as completed"}"><span>${task.completed ? "✓" : ""}</span></button>
      <div class="task-info">
        <div class="task-title">${escapeHTML(task.title)}</div>
        <div class="task-meta">Added ${escapeHTML(task.createdLabel)}</div>
      </div>
      <span class="priority ${task.priority}">${task.priority === "high" ? "High" : task.priority === "low" ? "Low" : "Normal"}</span>
      <button class="delete-button" data-action="delete" aria-label="Delete task" title="Delete task">×</button>
    </article>`).join("");

  emptyState.classList.toggle("show", visibleTasks.length === 0);
  if (tasks.length === 0) {
    emptyState.querySelector("strong").textContent = "No tasks here yet";
    emptyState.querySelector("p").textContent = "Add a task above and make your day count.";
  } else if (visibleTasks.length === 0) {
    emptyState.querySelector("strong").textContent = "No matching tasks";
    emptyState.querySelector("p").textContent = "Try another filter or search term.";
  }

  updateStats();
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const active = total - completed;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("totalStat").textContent = total;
  document.getElementById("activeStat").textContent = active;
  document.getElementById("completedStat").textContent = completed;
  document.getElementById("allCount").textContent = total;
  document.getElementById("progressPercent").textContent = `${percent}%`;
  document.getElementById("progressFill").style.width = `${percent}%`;
  document.getElementById("progressText").textContent = total ? `${completed} of ${total} tasks completed` : "Let's get started!";
  document.getElementById("taskSummary").textContent = `${active} left to do · ${completed} completed`;
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    showToast("Please enter a task first.");
    taskInput.focus();
    return;
  }
  tasks.unshift({
    id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title,
    priority: priorityInput.value,
    completed: false,
    createdLabel: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })
  });
  saveTasks();
  taskInput.value = "";
  priorityInput.value = "normal";
  setFilter("all");
  showToast("Task added to your list!");
  taskInput.focus();
});

taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest(".task-row");
  const task = tasks.find(item => item.id === row.dataset.id);
  if (!task) return;

  if (button.dataset.action === "toggle") {
    task.completed = !task.completed;
    showToast(task.completed ? "Nice work! Task completed." : "Task moved back to in progress.");
  } else if (button.dataset.action === "delete") {
    tasks = tasks.filter(item => item.id !== task.id);
    showToast("Task deleted.");
  }
  saveTasks();
  renderTasks();
});

document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});
searchInput.addEventListener("input", renderTasks);

document.getElementById("clearCompleted").addEventListener("click", () => {
  const completedCount = tasks.filter(task => task.completed).length;
  if (!completedCount) {
    showToast("There are no completed tasks to clear.");
    return;
  }
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
  showToast(`${completedCount} completed task${completedCount === 1 ? "" : "s"} cleared.`);
});

const themeToggle = document.getElementById("themeToggle");
function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  themeToggle.textContent = theme === "dark" ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
applyTheme(localStorage.getItem(THEME_KEY) || "light");
themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, nextTheme);
  applyTheme(nextTheme);
});

document.getElementById("todayLabel").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "short", month: "short", day: "numeric"
});

renderTasks();
