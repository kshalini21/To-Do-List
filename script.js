// ---------- 1. Find the elements on the page ----------
const taskInput = document.getElementById("taskInput");
const dateInput = document.getElementById("dateInput");
const priorityInput = document.getElementById("priorityInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const emptyMsg = document.getElementById("emptyMsg");
const clearBtn = document.getElementById("clearBtn");
const filterButtons = document.querySelectorAll(".filter");
const todayDate = document.getElementById("todayDate");
const taskCount = document.getElementById("taskCount");
const progressText = document.getElementById("progressText");
const barFill = document.getElementById("barFill");

// ---------- 2. App data ----------
const STORAGE_KEY = "todoTasksV2";

let tasks = loadTasks();      // the list of all tasks
let currentFilter = "all";    // "all", "active" or "done"
let editingId = null;         // id of the task being edited (or null)

// ---------- 3. LocalStorage: load and save ----------
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ---------- 4. Small helper functions ----------
// create an element with a class and optional text
function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// today's date as "yyyy-mm-dd" (local time)
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// "2026-12-15" becomes "15 Dec"
function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function isOverdue(task) {
  return !task.done && task.date && task.date < todayString();
}

function matchesFilter(task) {
  if (currentFilter === "active") return !task.done;
  if (currentFilter === "done") return task.done;
  return true;
}

// ---------- 5. Build one task on the page ----------
function buildTaskItem(task) {
  const li = el("li", "task" + (task.done ? " done" : ""));

  // checkbox: mark complete
  const checkbox = el("input", "check");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", "Mark task complete");
  checkbox.addEventListener("change", function () {
    task.done = checkbox.checked;
    saveTasks();
    renderTasks();
  });

  // title + priority dot + priority pill + due date
  const body = el("div", "task-body");
  const title = el("div", "task-title", task.text);
  const meta = el("div", "task-meta");
  meta.appendChild(el("span", "dot dot-" + task.priority));
  meta.appendChild(el("span", "pill", capitalize(task.priority)));
  if (task.date) {
    const due = el("span", "due" + (isOverdue(task) ? " overdue" : ""), "Due " + formatDate(task.date));
    meta.appendChild(due);
  }
  body.appendChild(title);
  body.appendChild(meta);

  // Edit and Delete buttons
  const actions = el("div", "actions");

  const editBtn = el("button", "link-btn", "Edit");
  editBtn.addEventListener("click", function () {
    editingId = task.id;
    renderTasks();
  });

  const deleteBtn = el("button", "link-btn delete", "Delete");
  deleteBtn.addEventListener("click", function () {
    tasks = tasks.filter(function (t) {
      return t.id !== task.id;
    });
    saveTasks();
    renderTasks();
  });

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(checkbox);
  li.appendChild(body);
  li.appendChild(actions);
  return li;
}

// ---------- 6. Build a task in edit mode ----------
function buildEditItem(task) {
  const li = el("li", "task task-edit");

  const textField = el("input");
  textField.type = "text";
  textField.value = task.text;
  textField.setAttribute("aria-label", "Task name");

  const row = el("div", "edit-row");

  const dateField = el("input");
  dateField.type = "date";
  dateField.value = task.date || "";
  dateField.setAttribute("aria-label", "Due date");

  const priorityField = el("select");
  ["high", "medium", "low"].forEach(function (level) {
    const option = el("option", "", capitalize(level));
    option.value = level;
    if (level === task.priority) option.selected = true;
    priorityField.appendChild(option);
  });
  priorityField.setAttribute("aria-label", "Priority");

  row.appendChild(dateField);
  row.appendChild(priorityField);

  const buttons = el("div", "edit-buttons");
  const cancelBtn = el("button", "btn-secondary", "Cancel");
  const saveBtn = el("button", "btn-primary", "Save");
  buttons.appendChild(cancelBtn);
  buttons.appendChild(saveBtn);

  function save() {
    const newText = textField.value.trim();
    if (newText === "") return;
    task.text = newText;
    task.date = dateField.value;
    task.priority = priorityField.value;
    editingId = null;
    saveTasks();
    renderTasks();
  }

  function cancel() {
    editingId = null;
    renderTasks();
  }

  saveBtn.addEventListener("click", save);
  cancelBtn.addEventListener("click", cancel);
  textField.addEventListener("keydown", function (event) {
    if (event.key === "Enter") save();
    if (event.key === "Escape") cancel();
  });

  li.appendChild(textField);
  li.appendChild(row);
  li.appendChild(buttons);
  return li;
}

// ---------- 7. Draw everything on the page ----------
function renderTasks() {
  taskList.innerHTML = "";

  const visibleTasks = tasks.filter(matchesFilter);
  visibleTasks.forEach(function (task) {
    const item = task.id === editingId ? buildEditItem(task) : buildTaskItem(task);
    taskList.appendChild(item);
  });

  // progress card, counter and clear button
  const total = tasks.length;
  const doneCount = tasks.filter(function (t) {
    return t.done;
  }).length;

  progressText.textContent = doneCount + " of " + total + " done";
  barFill.style.width = total === 0 ? "0%" : (doneCount / total) * 100 + "%";
  taskCount.textContent = total + (total === 1 ? " task" : " tasks");
  clearBtn.hidden = doneCount === 0;

  // empty message
  if (visibleTasks.length === 0) {
    emptyMsg.hidden = false;
    emptyMsg.textContent = total === 0 ? "No tasks yet. Add one above!" : "No tasks in this view.";
  } else {
    emptyMsg.hidden = true;
  }

  // highlight the active filter button
  filterButtons.forEach(function (button) {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

// ---------- 8. Add a new task ----------
function addTask() {
  const text = taskInput.value.trim();
  if (text === "") {
    taskInput.focus();
    return;
  }

  tasks.push({
    id: Date.now() + Math.random(),
    text: text,
    date: dateInput.value,
    priority: priorityInput.value,
    done: false
  });

  taskInput.value = "";
  dateInput.value = "";
  priorityInput.value = "medium";
  taskInput.focus();

  saveTasks();
  renderTasks();
}

// ---------- 9. Event listeners ----------
addBtn.addEventListener("click", addTask);

taskInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    addTask();
  }
});

filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    renderTasks();
  });
});

clearBtn.addEventListener("click", function () {
  tasks = tasks.filter(function (t) {
    return !t.done;
  });
  saveTasks();
  renderTasks();
});

// ---------- 10. Start the app ----------
todayDate.textContent = new Date().toLocaleDateString("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long"
});

renderTasks();