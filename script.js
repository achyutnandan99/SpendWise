// SpendWise: student expense and budget manager
const CATEGORIES = [
  "Food", "Travel", "Shopping", "Education",
  "Entertainment", "Health", "Bills", "Other"
];
const COLORS = [
  "#23966b", "#f0a45b", "#8e79cf", "#5ba5c7",
  "#e17e83", "#78b6a0", "#b4a36a", "#9aa79f"
];
const ICONS = {
  Food: "☕", Travel: "🚌", Shopping: "🛍", Education: "📚",
  Entertainment: "🎬", Health: "＋", Bills: "⌂", Other: "✦", Income: "↙"
};
const today = new Date();
const monthKey = getDateString(today).slice(0, 7);
const DEFAULT_BUDGET = 10000;
const DEFAULT_CATEGORY_BUDGETS = {
  Food: 2500, Travel: 1500, Shopping: 1500, Education: 2000,
  Entertainment: 1000, Health: 700, Bills: 500, Other: 800
};
const DEFAULT_GOALS = [
  { id: 1, name: "New laptop", target: 60000, saved: 12000 },
  { id: 2, name: "Emergency fund", target: 15000, saved: 4500 }
];
const sampleTransactions = [
  { id: 1, name: "Monthly allowance", amount: 8000, type: "income", category: "Income", date: monthKey + "-01" },
  { id: 2, name: "Canteen lunch", amount: 180, type: "expense", category: "Food", date: monthKey + "-02" },
  { id: 3, name: "Auto to campus", amount: 120, type: "expense", category: "Travel", date: monthKey + "-03" },
  { id: 4, name: "Course material", amount: 650, type: "expense", category: "Education", date: monthKey + "-04" },
  { id: 5, name: "Coffee with friends", amount: 160, type: "expense", category: "Food", date: monthKey + "-06" },
  { id: 6, name: "Freelance work", amount: 1500, type: "income", category: "Income", date: monthKey + "-08" },
  { id: 7, name: "Movie night", amount: 350, type: "expense", category: "Entertainment", date: monthKey + "-09" }
];
// Small helper functions
function getDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2
  });
}
function readStorage(key, defaultValue) {
  try {
    const savedValue = localStorage.getItem(key);
    return savedValue === null ? defaultValue : JSON.parse(savedValue);
  } catch (error) {
    console.warn("Could not read saved data:", key, error);
    return defaultValue;
  }
}
function saveData() {
  localStorage.setItem("sw_transactions", JSON.stringify(transactions));
  localStorage.setItem("sw_budget", monthlyBudget);
  localStorage.setItem("sw_category_budgets", JSON.stringify(categoryBudgets));
  localStorage.setItem("sw_goals", JSON.stringify(goals));
}
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
}
function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
}
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}
// Load saved data. Use sample transactions when the browser has no saved data.
let transactions = readStorage("sw_transactions", sampleTransactions.map(item => ({ ...item })));
if (!Array.isArray(transactions)) transactions = sampleTransactions.map(item => ({ ...item }));
let monthlyBudget = Number(localStorage.getItem("sw_budget"));
if (!Number.isFinite(monthlyBudget) || monthlyBudget <= 0) {
  monthlyBudget = DEFAULT_BUDGET;
}
let categoryBudgets = readStorage("sw_category_budgets", { ...DEFAULT_CATEGORY_BUDGETS });
if (!categoryBudgets || typeof categoryBudgets !== "object" || Array.isArray(categoryBudgets)) {
  categoryBudgets = { ...DEFAULT_CATEGORY_BUDGETS };
}
let goals = readStorage("sw_goals", DEFAULT_GOALS.map(goal => ({ ...goal })));
if (!Array.isArray(goals)) goals = [];
function getCurrentMonthTransactions() {
  return transactions.filter(item => typeof item.date === "string" && item.date.slice(0, 7) === monthKey);
}
function getMonthlyTotals() {
  const monthTransactions = getCurrentMonthTransactions();
  const income = monthTransactions
    .filter(item => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);
  const expenses = monthTransactions
    .filter(item => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);
  return { income, expenses };
}
function createTransactionRow(item, showActions = false) {
  const icon = ICONS[item.category] || "✦";
  const sign = item.type === "income" ? "+" : "−";
  const amountClass = item.type === "income" ? "amount-income" : "amount-expense";
  const typeColumn = showActions ? `<td>${item.type}</td>` : "";
  const deleteColumn = showActions
    ? `<td><button class="delete-btn" data-delete="${item.id}" aria-label="Delete transaction">×</button></td>`
    : "";
  return `
    <tr>
      <td><div class="transaction-name"><span class="tx-icon">${icon}</span>${escapeHTML(item.name)}</div></td>
      <td><span class="category-tag">${escapeHTML(item.category)}</span></td>
      <td>${formatDate(item.date)}</td>
      ${typeColumn}
      <td class="${amountClass}">${sign}${money(item.amount)}</td>
      ${deleteColumn}
    </tr>`;
}
function drawDonutChart(categoryTotals, total) {
  const canvas = document.getElementById("donutChart");
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  const entries = Object.entries(categoryTotals).filter(entry => entry[1] > 0);
  if (entries.length === 0) {
    context.beginPath();
    context.arc(130, 110, 76, 0, Math.PI * 2);
    context.strokeStyle = "#edf2ee";
    context.lineWidth = 22;
    context.stroke();
    return;
  }
  let startAngle = -Math.PI / 2;
  entries.forEach(([category, amount]) => {
    const endAngle = startAngle + amount / total * Math.PI * 2;
    context.beginPath();
    context.arc(130, 110, 76, startAngle, endAngle);
    context.strokeStyle = COLORS[CATEGORIES.indexOf(category)] || "#9aa79f";
    context.lineWidth = 22;
    context.stroke();
    startAngle = endAngle;
  });
}
function renderDashboard() {
  const { income, expenses } = getMonthlyTotals();
  const categoryTotals = {};
  getCurrentMonthTransactions()
    .filter(item => item.type === "expense")
    .forEach(item => {
      categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.amount;
    });
  document.getElementById("balanceValue").textContent = money(income - expenses);
  document.getElementById("incomeValue").textContent = money(income);
  document.getElementById("expenseValue").textContent = money(expenses);
  document.getElementById("savingRate").textContent =
    (income ? Math.max(0, Math.round((income - expenses) / income * 100)) : 0) + "%";
  document.getElementById("chartTotal").textContent = money(expenses);
  drawDonutChart(categoryTotals, expenses || 1);
  const legend = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([category]) => {
      const color = COLORS[CATEGORIES.indexOf(category)] || "#9aa79f";
      return `<span class="legend-item"><i class="legend-dot" style="background:${color}"></i>${category}</span>`;
    }).join("");
  document.getElementById("categoryLegend").innerHTML =
    legend || '<span class="muted">No expenses recorded yet</span>';
  document.getElementById("budgetSpent").textContent = money(expenses);
  document.getElementById("budgetLimit").textContent = "of " + money(monthlyBudget);
  const budgetPercent = monthlyBudget ? Math.min(100, expenses / monthlyBudget * 100) : 0;
  const progress = document.getElementById("budgetProgress");
  progress.style.width = budgetPercent + "%";
  progress.style.background = expenses > monthlyBudget ? "#d97961" : "var(--green)";
  document.getElementById("budgetRemaining").textContent = expenses > monthlyBudget
    ? `You are ${money(expenses - monthlyBudget)} over budget.`
    : `${money(monthlyBudget - expenses)} remaining this month.`;
  document.getElementById("miniBudgetList").innerHTML = ["Food", "Travel", "Shopping"]
    .map(category => {
      const spent = categoryTotals[category] || 0;
      return `<div class="mini-budget-row"><span>${category}</span><strong>${money(spent)} / ${money(categoryBudgets[category])}</strong></div>`;
    }).join("");
  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, 5);
  document.getElementById("recentRows").innerHTML = recent
    .map(item => createTransactionRow(item)).join("") ||
    '<tr><td colspan="4" class="empty-state">No transactions yet.</td></tr>';
}
function renderTransactions() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const type = document.getElementById("typeFilter").value;
  const category = document.getElementById("categoryFilter").value;
  const filtered = transactions.filter(item => {
    const matchesSearch = String(item.name || "").toLowerCase().includes(search) ||
      String(item.category || "").toLowerCase().includes(search);
    const matchesType = type === "all" || item.type === type;
    const matchesCategory = category === "all" || item.category === category;
    return matchesSearch && matchesType && matchesCategory;
  }).sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("allRows").innerHTML =
    filtered.map(item => createTransactionRow(item, true)).join("");
  document.getElementById("emptyTransactions").hidden = filtered.length > 0;
}
function renderBudgets() {
  const { expenses } = getMonthlyTotals();
  document.getElementById("budgetPageLimit").textContent = money(monthlyBudget);
  document.getElementById("budgetPageRemaining").textContent = money(monthlyBudget - expenses);
  document.getElementById("budgetCards").innerHTML = CATEGORIES.map((category, index) => {
    const spent = getCurrentMonthTransactions()
      .filter(item => item.type === "expense" && item.category === category)
      .reduce((total, item) => total + item.amount, 0);
    const limit = categoryBudgets[category] || 0;
    const percent = limit ? Math.min(100, spent / limit * 100) : 0;
    const message = spent > limit
      ? money(spent - limit) + " over your limit"
      : money(limit - spent) + " left to spend";
    return `
      <article class="budget-category">
        <div class="budget-category-head">
          <strong>${ICONS[category]} &nbsp;${category}</strong>
          <span>${money(spent)} / ${money(limit)}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${percent}%;background:${COLORS[index]}"></div></div>
        <p>${message}</p>
      </article>`;
  }).join("");
}
function renderAnalytics() {
  // Analytics uses all recorded transactions, not only the current month.
  const expenses = transactions.filter(item => item.type === "expense");
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const categoryTotals = {};
  expenses.forEach(item => {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.amount;
  });
  const categories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const largest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
  document.getElementById("averageExpense").textContent = money(expenses.length ? total / expenses.length : 0);
  document.getElementById("largestExpense").textContent = money(largest ? largest.amount : 0);
  document.getElementById("largestLabel").textContent = largest ? largest.name : "No expenses yet";
  document.getElementById("transactionCount").textContent = transactions.length;
  document.getElementById("topCategory").textContent = categories.length ? categories[0][0] : "—";
  document.getElementById("analyticsBars").innerHTML = categories.map(([category, amount]) => {
    const percent = Math.round(amount / (total || 1) * 100);
    const color = COLORS[CATEGORIES.indexOf(category)] || "#23966b";
    return `
      <div>
        <div class="bar-row-top"><strong>${category}</strong><span>${money(amount)} · ${percent}%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${percent}%;background:${color}"></div></div>
      </div>`;
  }).join("") || '<p class="muted">Add expenses to see your category breakdown.</p>';
  document.getElementById("moneyInsight").textContent = categories.length
    ? `Your highest spending category is ${categories[0][0]} at ${money(categories[0][1])}. ${categories.length > 1 ? "Review this category to find small savings opportunities." : "Start adding more expenses to compare your habits."}`
    : "Add a few transactions to discover your spending patterns.";
}
function renderGoals() {
  document.getElementById("goalGrid").innerHTML = goals.map(goal => {
    const percent = Math.min(100, goal.saved / goal.target * 100);
    return `
      <article class="goal-card">
        <div class="goal-card-top"><span class="goal-icon">◇</span><span class="muted">${Math.round(percent)}% complete</span></div>
        <h3>${escapeHTML(goal.name)}</h3>
        <div class="goal-numbers"><span>${money(goal.saved)} saved</span><strong>${money(goal.target)}</strong></div>
        <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
        <button data-add-saving="${goal.id}">＋ Add savings</button>
      </article>`;
  }).join("") || '<p class="muted">No goals yet. Create your first savings goal!</p>';
}
function renderAll() {
  renderDashboard();
  renderTransactions();
  renderBudgets();
  renderAnalytics();
  renderGoals();
  saveData();
}
// Page navigation
function navigate(page) {
  const pageElement = document.getElementById(page + "Page");
  if (!pageElement) return;
  document.querySelectorAll(".page").forEach(item => item.classList.remove("active-page"));
  pageElement.classList.add("active-page");
  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });
  const pageNames = {
    dashboard: "Dashboard", transactions: "Transactions", budgets: "Budgets",
    analytics: "Analytics", goals: "Savings goals"
  };
  document.getElementById("pageCrumb").textContent = pageNames[page];
  document.getElementById("sidebar").classList.remove("open");
}
document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    navigate(link.dataset.page);
  });
});
document.querySelectorAll('a[href="#budgets"], a[href="#transactions"]').forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    navigate(link.getAttribute("href").slice(1));
  });
});
document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
document.getElementById("todayLabel").textContent = today.toLocaleDateString("en-IN", {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
});
// Modals
function openModal(id) {
  document.getElementById(id).classList.add("show");
}
function closeModals() {
  document.querySelectorAll(".modal-backdrop").forEach(modal => modal.classList.remove("show"));
}
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", closeModals);
});
document.querySelectorAll(".modal-backdrop").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModals();
  });
});
// Add transactions
function openTransactionForm() {
  document.getElementById("transactionForm").reset();
  document.getElementById("txDate").value = getDateString(today);
  document.getElementById("txCategory").innerHTML = CATEGORIES
    .map(category => `<option>${category}</option>`).join("");
  openModal("transactionModal");
}
document.getElementById("quickAdd").onclick = openTransactionForm;
document.getElementById("addTransactionBtn").onclick = openTransactionForm;
document.getElementById("transactionForm").addEventListener("submit", event => {
  event.preventDefault();
  const type = document.getElementById("txType").value;
  transactions.push({
    id: Date.now(),
    name: document.getElementById("txName").value.trim(),
    amount: Number(document.getElementById("txAmount").value),
    type,
    category: type === "income" ? "Income" : document.getElementById("txCategory").value,
    date: document.getElementById("txDate").value
  });
  closeModals();
  renderAll();
  showToast("Transaction saved successfully!");
});
// Search and filter transactions
const categoryFilter = document.getElementById("categoryFilter");
categoryFilter.innerHTML = '<option value="all">All categories</option>' +
  [...CATEGORIES, "Income"].map(category => `<option>${category}</option>`).join("");
document.getElementById("searchInput").addEventListener("input", renderTransactions);
document.getElementById("typeFilter").addEventListener("change", renderTransactions);
categoryFilter.addEventListener("change", renderTransactions);
// Delete one transaction
function deleteTransaction(id) {
  const transaction = transactions.find(item => String(item.id) === String(id));
  if (!transaction) return;
  const message = `Delete “${transaction.name}” (${money(transaction.amount)})? This cannot be undone.`;
  if (!confirm(message)) return;
  transactions = transactions.filter(item => String(item.id) !== String(id));
  renderAll();
  showToast("Transaction deleted.");
}
document.getElementById("allRows").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (button) deleteTransaction(button.dataset.delete);
});
// Clear transactions but keep budgets and savings goals
 document.getElementById("clearTransactions").addEventListener("click", () => {
  if (transactions.length === 0) {
    showToast("There are no transactions to clear.");
    return;
  }
  if (confirm(`Delete all ${transactions.length} transactions? Budgets and savings goals will remain unchanged.`)) {
    transactions = [];
    renderAll();
    showToast("All transactions cleared.");
  }
});
// Reset all saved data
 document.getElementById("clearAllData").addEventListener("click", () => {
  const message = "Reset the complete SpendWise workspace? This permanently deletes all transactions, budgets and savings goals from this browser.";
  if (!confirm(message)) return;
  transactions = [];
  monthlyBudget = DEFAULT_BUDGET;
  categoryBudgets = { ...DEFAULT_CATEGORY_BUDGETS };
  goals = [];
  renderAll();
  showToast("All SpendWise data has been reset.");
});
// Change monthly budget
document.getElementById("editBudgetBtn").onclick = () => {
  document.getElementById("budgetInput").value = monthlyBudget;
  openModal("budgetModal");
};
document.getElementById("budgetForm").addEventListener("submit", event => {
  event.preventDefault();
  monthlyBudget = Number(document.getElementById("budgetInput").value);
  closeModals();
  renderAll();
  showToast("Monthly budget updated!");
});
// Create savings goals and add money to them
document.getElementById("addGoalBtn").onclick = () => {
  document.getElementById("goalForm").reset();
  document.getElementById("goalSaved").value = 0;
  openModal("goalModal");
};
document.getElementById("goalForm").addEventListener("submit", event => {
  event.preventDefault();
  goals.push({
    id: Date.now(),
    name: document.getElementById("goalName").value.trim(),
    target: Number(document.getElementById("goalTarget").value),
    saved: Number(document.getElementById("goalSaved").value)
  });
  closeModals();
  renderAll();
  showToast("Savings goal created!");
});
document.getElementById("goalGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-add-saving]");
  if (!button) return;
  const goal = goals.find(item => item.id === Number(button.dataset.addSaving));
  if (!goal) return;
  const amount = Number(prompt(`How much would you like to add to ${goal.name}? (₹)`));
  if (amount > 0) {
    goal.saved = Math.min(goal.target, goal.saved + amount);
    renderAll();
    showToast("Savings progress updated!");
  }
});
// Restore the original sample transactions and settings
document.getElementById("resetDemo").onclick = () => {
  const message = "Restore the original demonstration data? Your current transactions, budgets and goals will be replaced.";
  if (!confirm(message)) return;
  transactions = sampleTransactions.map(item => ({ ...item }));
  monthlyBudget = DEFAULT_BUDGET;
  categoryBudgets = { ...DEFAULT_CATEGORY_BUDGETS };
  goals = DEFAULT_GOALS.map(goal => ({ ...goal }));
  renderAll();
  showToast("Sample data restored.");
};
// Show the application
renderAll();
