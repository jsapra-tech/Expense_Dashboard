const STORAGE_KEY = "daily-inr-expenses";
const BUDGET_KEY = "daily-inr-budget";

const categoryColors = {
  Food: "#156c5f",
  Travel: "#4267a8",
  Groceries: "#b97812",
  Bills: "#7d5bb8",
  Shopping: "#b94f5c",
  Health: "#2f8f68",
  Rent: "#5f646b",
  Other: "#8a6d3b",
};

const els = {
  form: document.querySelector("#expenseForm"),
  expenseId: document.querySelector("#expenseId"),
  amount: document.querySelector("#amount"),
  description: document.querySelector("#description"),
  date: document.querySelector("#date"),
  category: document.querySelector("#category"),
  payment: document.querySelector("#payment"),
  dailyBudget: document.querySelector("#dailyBudget"),
  saveButton: document.querySelector("#saveButton"),
  resetButton: document.querySelector("#resetButton"),
  todayLabel: document.querySelector("#todayLabel"),
  monthFilter: document.querySelector("#monthFilter"),
  prevMonth: document.querySelector("#prevMonth"),
  nextMonth: document.querySelector("#nextMonth"),
  viewMode: document.querySelector("#viewMode"),
  searchInput: document.querySelector("#searchInput"),
  categoryFilter: document.querySelector("#categoryFilter"),
  todayTotal: document.querySelector("#todayTotal"),
  budgetStatus: document.querySelector("#budgetStatus"),
  monthTotal: document.querySelector("#monthTotal"),
  monthCount: document.querySelector("#monthCount"),
  dailyAverage: document.querySelector("#dailyAverage"),
  activeDays: document.querySelector("#activeDays"),
  largestSpend: document.querySelector("#largestSpend"),
  largestSpendLabel: document.querySelector("#largestSpendLabel"),
  dailyBars: document.querySelector("#dailyBars"),
  categoryList: document.querySelector("#categoryList"),
  categoryTotal: document.querySelector("#categoryTotal"),
  expenseList: document.querySelector("#expenseList"),
  exportCsv: document.querySelector("#exportCsv"),
  exportJson: document.querySelector("#exportJson"),
  importJson: document.querySelector("#importJson"),
};

let expenses = readExpenses();

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const preciseCurrency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function todayKey() {
  return toDateKey(new Date());
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toMonthKey(date) {
  return toDateKey(date).slice(0, 7);
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(dateKey, options = { day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-IN", options).format(parseDateKey(dateKey));
}

function money(amount, exact = false) {
  return (exact ? preciseCurrency : currency).format(amount || 0);
}

function readExpenses() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(isExpense) : [];
  } catch {
    return [];
  }
}

function isExpense(item) {
  return (
    item &&
    typeof item.id === "string" &&
    typeof item.description === "string" &&
    typeof item.date === "string" &&
    typeof item.category === "string" &&
    typeof item.payment === "string" &&
    Number.isFinite(Number(item.amount))
  );
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function getBudget() {
  return Number(localStorage.getItem(BUDGET_KEY) || 0);
}

function setBudget(value) {
  const amount = Math.max(0, Number(value) || 0);
  localStorage.setItem(BUDGET_KEY, String(amount));
}

function makeId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `expense-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function startOfMonth(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function endOfMonth(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month, 0);
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function isInSelectedMonth(expense) {
  return expense.date.slice(0, 7) === els.monthFilter.value;
}

function selectedMonthExpenses() {
  return expenses.filter(isInSelectedMonth);
}

function total(items) {
  return items.reduce((sum, item) => sum + Number(item.amount), 0);
}

function groupBy(items, getKey) {
  return items.reduce((groups, item) => {
    const key = getKey(item);
    groups[key] = (groups[key] || 0) + Number(item.amount);
    return groups;
  }, {});
}

function resetForm() {
  els.form.reset();
  els.expenseId.value = "";
  els.date.value = todayKey();
  els.dailyBudget.value = getBudget() || "";
  els.saveButton.querySelector("span:last-child").textContent = "Save expense";
  els.amount.focus();
}

function render() {
  const monthItems = selectedMonthExpenses();
  const todayItems = expenses.filter((expense) => expense.date === todayKey());
  const monthTotal = total(monthItems);
  const dailyBudget = getBudget();
  const activeDates = new Set(monthItems.map((expense) => expense.date));
  const largest = monthItems.reduce((winner, item) => {
    return !winner || Number(item.amount) > Number(winner.amount) ? item : winner;
  }, null);

  els.todayLabel.textContent = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const todayTotal = total(todayItems);
  els.todayTotal.textContent = money(todayTotal);

  if (dailyBudget > 0) {
    const left = dailyBudget - todayTotal;
    els.budgetStatus.textContent =
      left >= 0 ? `${money(left)} left from daily budget` : `${money(Math.abs(left))} over daily budget`;
    els.budgetStatus.className = left >= 0 ? "budget-good" : "budget-warn";
  } else {
    els.budgetStatus.textContent = "No daily budget set";
    els.budgetStatus.className = "";
  }

  els.monthTotal.textContent = money(monthTotal);
  els.monthCount.textContent = `${monthItems.length} ${monthItems.length === 1 ? "entry" : "entries"}`;
  els.dailyAverage.textContent = money(activeDates.size ? monthTotal / activeDates.size : 0);
  els.activeDays.textContent = `${activeDates.size} active ${activeDates.size === 1 ? "day" : "days"}`;
  els.largestSpend.textContent = money(largest ? Number(largest.amount) : 0);
  els.largestSpendLabel.textContent = largest ? largest.description : "No expenses";

  renderDailyBars(monthItems);
  renderCategories(monthItems);
  renderExpenseList(monthItems);
}

function renderDailyBars(monthItems) {
  const dailyTotals = groupBy(monthItems, (expense) => expense.date);
  const dates = (els.viewMode.value === "last7" ? lastSevenDays() : selectedMonthDays()).filter((date) => {
    return (dailyTotals[date] || 0) > 0;
  });
  const max = Math.max(1, ...dates.map((date) => dailyTotals[date] || 0));

  if (!dates.length) {
    els.dailyBars.innerHTML = `<div class="empty-state">No spending days in this view</div>`;
    return;
  }

  els.dailyBars.replaceChildren(
    ...dates.map((date) => {
      const amount = dailyTotals[date] || 0;
      const row = document.createElement("div");
      row.className = "bar-row";

      const label = document.createElement("span");
      label.className = "bar-label";
      label.textContent = formatDate(date);

      const track = document.createElement("div");
      track.className = "bar-track";

      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.setProperty("--bar-width", `${Math.max(2, (amount / max) * 100)}%`);
      track.append(fill);

      const value = document.createElement("span");
      value.className = "bar-value";
      value.textContent = money(amount);

      row.append(label, track, value);
      return row;
    }),
  );
}

function selectedMonthDays() {
  const monthKey = els.monthFilter.value;
  const start = startOfMonth(monthKey);
  const end = endOfMonth(monthKey);
  const currentMonth = monthKey === toMonthKey(new Date());
  const last = currentMonth ? new Date() : end;
  const dates = [];

  for (let date = start; date <= last; date = addDays(date, 1)) {
    dates.push(toDateKey(date));
  }

  return dates;
}

function lastSevenDays() {
  const dates = [];
  const end = parseDateKey(`${els.monthFilter.value}-${String(new Date().getDate()).padStart(2, "0")}`);
  const safeEnd =
    els.monthFilter.value === toMonthKey(new Date()) ? new Date() : endOfMonth(els.monthFilter.value);

  for (let index = 6; index >= 0; index -= 1) {
    dates.push(toDateKey(addDays(safeEnd, -index)));
  }

  return dates;
}

function renderCategories(monthItems) {
  const groups = groupBy(monthItems, (expense) => expense.category);
  const entries = Object.entries(groups).sort((a, b) => b[1] - a[1]);
  const categoryTotal = total(monthItems);
  const maxCategory = Math.max(1, ...entries.map(([, amount]) => amount));
  els.categoryTotal.textContent = money(categoryTotal);

  if (!entries.length) {
    els.categoryList.innerHTML = `<div class="empty-state">No categories yet</div>`;
    return;
  }

  els.categoryList.replaceChildren(
    ...entries.map(([category, amount]) => {
      const item = document.createElement("div");
      item.className = "category-bar";

      const line = document.createElement("div");
      line.className = "category-bar-label";

      const name = document.createElement("span");
      name.textContent = category;

      const value = document.createElement("span");
      const percentage = categoryTotal ? Math.round((amount / categoryTotal) * 100) : 0;
      value.textContent = `${money(amount)} - ${percentage}%`;
      line.append(name, value);

      const track = document.createElement("div");
      track.className = "category-bar-track";

      const fill = document.createElement("div");
      fill.className = "category-bar-fill";
      fill.style.setProperty("--bar-width", `${Math.max(8, (amount / maxCategory) * 100)}%`);
      fill.style.setProperty("--category-color", categoryColors[category] || categoryColors.Other);
      track.append(fill);

      item.append(line, track);
      return item;
    }),
  );
}

function renderExpenseList(monthItems) {
  const searchTerm = els.searchInput.value.trim().toLowerCase();
  const category = els.categoryFilter.value;
  const visible = monthItems
    .filter((expense) => category === "All" || expense.category === category)
    .filter((expense) => {
      const haystack = `${expense.description} ${expense.category} ${expense.payment}`.toLowerCase();
      return haystack.includes(searchTerm);
    })
    .sort((a, b) => {
      const byDate = b.date.localeCompare(a.date);
      return byDate || String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

  if (!visible.length) {
    els.expenseList.innerHTML = `<div class="empty-state">No expenses match this view</div>`;
    return;
  }

  els.expenseList.replaceChildren(...visible.map(createExpenseRow));
}

function createExpenseRow(expense) {
  const row = document.createElement("article");
  row.className = "expense-item";

  const info = document.createElement("div");
  const title = document.createElement("div");
  title.className = "expense-title";

  const dot = document.createElement("span");
  dot.className = "category-dot";
  dot.style.setProperty("--category-color", categoryColors[expense.category] || categoryColors.Other);

  const description = document.createElement("span");
  description.textContent = expense.description;
  title.append(dot, description);

  const meta = document.createElement("div");
  meta.className = "expense-meta";
  meta.textContent = `${formatDate(expense.date, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })} - ${expense.category} - ${expense.payment}`;

  info.append(title, meta);

  const amount = document.createElement("div");
  amount.className = "expense-amount";
  amount.textContent = money(Number(expense.amount), true);

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const edit = document.createElement("button");
  edit.type = "button";
  edit.title = "Edit expense";
  edit.setAttribute("aria-label", `Edit ${expense.description}`);
  edit.dataset.action = "edit";
  edit.dataset.id = expense.id;
  edit.innerHTML = "&#9998;";

  const remove = document.createElement("button");
  remove.type = "button";
  remove.title = "Delete expense";
  remove.setAttribute("aria-label", `Delete ${expense.description}`);
  remove.dataset.action = "delete";
  remove.dataset.id = expense.id;
  remove.innerHTML = "&times;";

  actions.append(edit, remove);
  row.append(info, amount, actions);
  return row;
}

function upsertExpense(event) {
  event.preventDefault();
  const amount = Number(els.amount.value);

  if (!Number.isFinite(amount) || amount <= 0) {
    els.amount.focus();
    return;
  }

  setBudget(els.dailyBudget.value);

  const existingId = els.expenseId.value;
  const nextExpense = {
    id: existingId || makeId(),
    amount,
    description: els.description.value.trim(),
    date: els.date.value,
    category: els.category.value,
    payment: els.payment.value,
    createdAt: existingId
      ? expenses.find((expense) => expense.id === existingId)?.createdAt || new Date().toISOString()
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (existingId) {
    expenses = expenses.map((expense) => (expense.id === existingId ? nextExpense : expense));
  } else {
    expenses = [nextExpense, ...expenses];
  }

  saveExpenses();
  resetForm();
  render();
}

function editExpense(id) {
  const expense = expenses.find((item) => item.id === id);
  if (!expense) return;

  els.expenseId.value = expense.id;
  els.amount.value = expense.amount;
  els.description.value = expense.description;
  els.date.value = expense.date;
  els.category.value = expense.category;
  els.payment.value = expense.payment;
  els.dailyBudget.value = getBudget() || "";
  els.saveButton.querySelector("span:last-child").textContent = "Update expense";
  els.amount.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteExpense(id) {
  const expense = expenses.find((item) => item.id === id);
  if (!expense) return;

  const shouldDelete = window.confirm(`Delete "${expense.description}"?`);
  if (!shouldDelete) return;

  expenses = expenses.filter((item) => item.id !== id);
  saveExpenses();
  render();
}

function moveMonth(delta) {
  const [year, month] = els.monthFilter.value.split("-").map(Number);
  const next = new Date(year, month - 1 + delta, 1);
  els.monthFilter.value = toMonthKey(next);
  render();
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportCsv() {
  const rows = [
    ["Date", "Description", "Category", "Payment", "Amount INR"],
    ...expenses
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((expense) => [
        expense.date,
        expense.description,
        expense.category,
        expense.payment,
        Number(expense.amount).toFixed(2),
      ]),
  ];

  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  downloadFile(`expenses-${todayKey()}.csv`, csv, "text/csv;charset=utf-8");
}

function exportJson() {
  const backup = {
    exportedAt: new Date().toISOString(),
    dailyBudget: getBudget(),
    expenses,
  };
  downloadFile(`expenses-backup-${todayKey()}.json`, JSON.stringify(backup, null, 2), "application/json");
}

async function importJson(event) {
  const [file] = event.target.files;
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    const importedExpenses = Array.isArray(data) ? data : data.expenses;

    if (!Array.isArray(importedExpenses) || !importedExpenses.every(isExpense)) {
      throw new Error("Invalid backup file");
    }

    const shouldReplace = window.confirm("Replace current expenses with this backup?");
    if (!shouldReplace) return;

    expenses = importedExpenses.map((expense) => ({
      ...expense,
      amount: Number(expense.amount),
      updatedAt: expense.updatedAt || new Date().toISOString(),
      createdAt: expense.createdAt || new Date().toISOString(),
    }));

    if (Number.isFinite(Number(data.dailyBudget))) {
      setBudget(data.dailyBudget);
      els.dailyBudget.value = getBudget() || "";
    }

    saveExpenses();
    render();
  } catch (error) {
    window.alert(error.message || "Could not import backup");
  } finally {
    event.target.value = "";
  }
}

function handleExpenseAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  if (button.dataset.action === "edit") {
    editExpense(button.dataset.id);
  }

  if (button.dataset.action === "delete") {
    deleteExpense(button.dataset.id);
  }
}

function init() {
  els.date.value = todayKey();
  els.monthFilter.value = toMonthKey(new Date());
  els.dailyBudget.value = getBudget() || "";

  els.form.addEventListener("submit", upsertExpense);
  els.resetButton.addEventListener("click", resetForm);
  els.monthFilter.addEventListener("change", render);
  els.prevMonth.addEventListener("click", () => moveMonth(-1));
  els.nextMonth.addEventListener("click", () => moveMonth(1));
  els.viewMode.addEventListener("change", render);
  els.searchInput.addEventListener("input", render);
  els.categoryFilter.addEventListener("change", render);
  els.expenseList.addEventListener("click", handleExpenseAction);
  els.exportCsv.addEventListener("click", exportCsv);
  els.exportJson.addEventListener("click", exportJson);
  els.importJson.addEventListener("change", importJson);
  els.dailyBudget.addEventListener("change", () => {
    setBudget(els.dailyBudget.value);
    render();
  });

  render();
}

init();
