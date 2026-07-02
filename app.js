/**
 * EQUI-SPLIT – Core Application Engine (Mobile-First)
 * Handles state management, tab switching navigation, CRUD operations, and debt settlements.
 */

// ==========================================================================
// STATE MANAGEMENT & SCHEMAS (Simplified)
// ==========================================================================

let state = {
  members: [],
  expenses: [],
  settings: {
    currency: '₹',
    theme: 'dark',
    activeTab: 'dashboard'
  }
};

function saveStateToLocalStorage() {
  localStorage.setItem('equisplit_user_state', JSON.stringify(state));
}

function loadStateFromLocalStorage() {
  const stored = localStorage.getItem('equisplit_user_state');
  if (stored) {
    try {
      state = JSON.parse(stored);
      if (!state.members) state.members = [];
      if (!state.expenses) state.expenses = [];
      if (!state.settings) state.settings = {};
      if (!state.settings.currency) state.settings.currency = '₹';
      if (!state.settings.theme) state.settings.theme = 'dark';
      if (!state.settings.activeTab) state.settings.activeTab = 'dashboard';
    } catch (e) {
      console.error("Error reading storage state", e);
      initializeEmptyState();
    }
  } else {
    initializeEmptyState();
  }
}

function initializeEmptyState() {
  state = {
    members: [],
    expenses: [],
    settings: {
      currency: '₹',
      theme: 'dark',
      activeTab: 'dashboard'
    }
  };
  saveStateToLocalStorage();
}

// ==========================================================================
// TOAST NOTIFICATIONS UTILITY
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle-2';
  if (type === 'error') iconName = 'alert-triangle';

  toast.innerHTML = `
    <i data-lucide="${iconName}" class="toast-icon"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => toast.classList.add('active'), 10);
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==========================================================================
// INITIALIZATION TRIGGER
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  loadStateFromLocalStorage();
  
  // Theme init
  document.documentElement.setAttribute('data-theme', state.settings.theme || 'dark');
  
  lucide.createIcons();
  
  // Setup Event Listeners
  setupThemeToggle();
  setupTabNavigation();
  setupMemberModal();
  setupExpenseModal();
  setupSettleModal();
  setupFilters();
  
  // Initial render
  renderApp();
  
  // Activate initial tab visual
  switchTab(state.settings.activeTab || 'dashboard');
});

// ==========================================================================
// NAVIGATION TAB CONTROLS (Mobile layout)
// ==========================================================================

function setupTabNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      switchTab(tabName);
    });
  });
  
  // FAB expense trigger
  const fab = document.getElementById('btn-fab-add-expense');
  fab.addEventListener('click', () => {
    openExpenseModal();
  });
}

function switchTab(tabName) {
  state.settings.activeTab = tabName;
  saveStateToLocalStorage();
  
  // Toggle bottom tab button styles
  document.querySelectorAll('.nav-tab').forEach(t => {
    if (t.dataset.tab === tabName) {
      t.classList.add('active');
    } else {
      t.classList.remove('active');
    }
  });
  
  // Toggle main panel sections visibility
  document.querySelectorAll('.tab-panel').forEach(panel => {
    if (panel.id === `tab-${tabName}`) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });
  
  // Dynamically update view sizes/renders if switching tabs
  if (tabName === 'expenses') {
    renderExpenseFeed();
  } else if (tabName === 'settlements') {
    const balances = calculateBalances();
    const settlements = calculateSettlements(balances);
    renderSettlements(settlements);
  }
}

// ==========================================================================
// APPLICATION RENDERING ENGINE
// ==========================================================================

function renderApp() {
  const currency = state.settings.currency || '₹';
  
  // 1. Calculations
  const balances = calculateBalances();
  const settlements = calculateSettlements(balances);
  
  // 2. Overview Stats (Dashboard)
  const totalExpense = state.expenses
    .filter(e => !e.isSettlement)
    .reduce((sum, e) => sum + e.amount, 0);
  
  document.getElementById('stat-total-expense').textContent = `${currency}${totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  document.getElementById('stat-total-members').textContent = state.members.length;
  
  // 3. UI Lists & Feeds
  renderMembersList(balances);
  renderSettlements(settlements);
  renderExpenseFeed();
  
  // 4. Dropdowns Update
  populateMemberDropdowns();
}

function calculateBalances() {
  const balances = {};
  
  state.members.forEach(m => {
    balances[m.id] = 0;
  });
  
  state.expenses.forEach(exp => {
    if (balances[exp.payerId] !== undefined) {
      balances[exp.payerId] += exp.amount;
    }
    
    if (exp.splitDetails) {
      Object.keys(exp.splitDetails).forEach(memberId => {
        if (balances[memberId] !== undefined) {
          balances[memberId] -= exp.splitDetails[memberId];
        }
      });
    }
  });
  
  return balances;
}

// --------------------------------------------------------------------------
// 1. MEMBERS LIST RENDERING
// --------------------------------------------------------------------------
function renderMembersList(balances) {
  const list = document.getElementById('members-list');
  const emptyState = document.getElementById('members-empty-state');
  const currency = state.settings.currency || '₹';
  
  list.innerHTML = '';
  
  if (state.members.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  state.members.forEach(m => {
    const net = balances[m.id] || 0;
    
    let statusClass = 'neutral';
    let statusText = 'Settled';
    let sign = '';
    
    if (net > 0.01) {
      statusClass = 'positive';
      statusText = 'is owed';
      sign = '+';
    } else if (net < -0.01) {
      statusClass = 'negative';
      statusText = 'owes';
    }
    
    const displayAmount = Math.abs(net).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    
    const li = document.createElement('li');
    li.className = 'member-item';
    li.innerHTML = `
      <div class="member-left">
        <div class="member-avatar ${m.colorClass || 'accent-purple'}">
          ${getInitials(m.name)}
        </div>
        <div class="member-details">
          <span class="member-name">${escapeHTML(m.name)}</span>
          <span class="member-balance-status">${statusText}</span>
        </div>
      </div>
      
      <div class="member-right" style="display: flex; align-items: center;">
        <div class="member-balance-info">
          <span class="member-balance-val ${statusClass}">${sign}${currency}${displayAmount}</span>
        </div>
        <div class="member-actions">
          <button class="btn-action-round btn-edit-member" data-id="${m.id}" title="Edit Member">
            <i data-lucide="edit-2" style="width: 13px; height: 13px;"></i>
          </button>
          <button class="btn-action-round danger btn-delete-member" data-id="${m.id}" title="Delete Member">
            <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i>
          </button>
        </div>
      </div>
    `;
    
    li.querySelector('.btn-edit-member').addEventListener('click', (e) => {
      e.stopPropagation();
      openMemberModal(m.id);
    });
    
    li.querySelector('.btn-delete-member').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteMember(m.id);
    });
    
    list.appendChild(li);
  });
  
  lucide.createIcons();
}

// --------------------------------------------------------------------------
// 2. SETTLEMENT ENGINE & LEDGER
// --------------------------------------------------------------------------
function calculateSettlements(balances) {
  const settlements = [];
  
  const accounts = Object.keys(balances).map(id => {
    return {
      id: id,
      name: state.members.find(m => m.id === id)?.name || 'Someone',
      colorClass: state.members.find(m => m.id === id)?.colorClass || 'accent-purple',
      balance: balances[id]
    };
  });
  
  let creditors = accounts.filter(a => a.balance > 0.01).sort((a, b) => b.balance - a.balance);
  let debtors = accounts.filter(a => a.balance < -0.01).sort((a, b) => a.balance - b.balance);
  
  let loops = 0;
  while (creditors.length > 0 && debtors.length > 0 && loops < 100) {
    loops++;
    const creditor = creditors[0];
    const debtor = debtors[0];
    
    const amt = Math.min(creditor.balance, -debtor.balance);
    
    settlements.push({
      fromId: debtor.id,
      fromName: debtor.name,
      fromColor: debtor.colorClass,
      toId: creditor.id,
      toName: creditor.name,
      toColor: creditor.colorClass,
      amount: Number(amt.toFixed(2))
    });
    
    creditor.balance -= amt;
    debtor.balance += amt;
    
    creditors = creditors.filter(a => a.balance > 0.01).sort((a, b) => b.balance - a.balance);
    debtors = debtors.filter(a => a.balance < -0.01).sort((a, b) => a.balance - b.balance);
  }
  
  return settlements;
}

function renderSettlements(settlements) {
  const container = document.getElementById('settlement-active-container');
  const emptyState = document.getElementById('settlement-empty-state');
  const list = document.getElementById('settlements-list');
  const currency = state.settings.currency || '₹';
  
  list.innerHTML = '';
  
  if (settlements.length === 0) {
    container.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  container.classList.remove('hidden');
  
  document.getElementById('settlement-headline').textContent = `${settlements.length} settlement transaction${settlements.length > 1 ? 's' : ''} to resolve debts`;
  
  settlements.forEach(deal => {
    const amt = deal.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const li = document.createElement('li');
    li.className = 'settlement-item';
    li.innerHTML = `
      <div class="settlement-flow">
        <div class="settlement-flow-actor">
          <div class="member-avatar ${deal.fromColor}">
            ${getInitials(deal.fromName)}
          </div>
          <span class="settlement-flow-name">${escapeHTML(deal.fromName)}</span>
        </div>
        
        <div class="settlement-flow-arrow">
          <div class="settlement-arrow-line"></div>
          <span class="settlement-flow-amount">${currency}${amt}</span>
        </div>
        
        <div class="settlement-flow-actor">
          <div class="member-avatar ${deal.toColor}">
            ${getInitials(deal.toName)}
          </div>
          <span class="settlement-flow-name">${escapeHTML(deal.toName)}</span>
        </div>
      </div>
      
      <button class="btn-settle-up-action" data-from="${deal.fromId}" data-to="${deal.toId}" data-amount="${deal.amount}">
        <i data-lucide="check" style="width: 13px; height: 13px;"></i> Record Payment
      </button>
    `;
    
    li.querySelector('.btn-settle-up-action').addEventListener('click', () => {
      openSettleModal(deal.fromId, deal.toId, deal.amount);
    });
    
    list.appendChild(li);
  });
  
  lucide.createIcons();
}

// --------------------------------------------------------------------------
// 3. TRANSACTION LOG FEED RENDER
// --------------------------------------------------------------------------
function renderExpenseFeed() {
  const feed = document.getElementById('expenses-feed');
  const emptyState = document.getElementById('expenses-empty-state');
  const currency = state.settings.currency || '₹';
  
  const searchVal = document.getElementById('expense-search').value.toLowerCase().trim();
  const filterMem = document.getElementById('filter-member').value;
  
  feed.innerHTML = '';
  
  const filtered = state.expenses.filter(e => {
    // 1. Text Search Description
    if (searchVal && !e.description.toLowerCase().includes(searchVal)) return false;
    
    // 2. Member filter
    if (filterMem !== 'all') {
      const isPayer = e.payerId === filterMem;
      const isOwer = e.splitDetails && e.splitDetails[filterMem] !== undefined;
      if (!isPayer && !isOwer) return false;
    }
    
    return true;
  });
  
  // Sort reverse chronological
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  filtered.forEach(exp => {
    const amt = exp.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const payerName = state.members.find(m => m.id === exp.payerId)?.name || 'Someone';
    
    const div = document.createElement('div');
    div.className = 'expense-item';
    
    let badgeHTML = '';
    let detailsHTML = '';
    let metaHTML = '';
    
    if (exp.isSettlement) {
      // Payment Settlement row styling
      const receiverId = Object.keys(exp.splitDetails)[0];
      const receiverName = state.members.find(m => m.id === receiverId)?.name || 'Someone';
      
      badgeHTML = `
        <div class="expense-cat-badge" style="background: rgba(16, 185, 129, 0.08) !important; color: var(--color-success) !important; border-color: rgba(16, 185, 129, 0.2) !important;">
          <i data-lucide="check-circle-2"></i>
        </div>
      `;
      
      detailsHTML = `
        <div class="expense-details">
          <span class="expense-desc" style="color: var(--color-success); font-weight: 700;">
            ${escapeHTML(payerName)} paid ${escapeHTML(receiverName)}
          </span>
          <span class="expense-subdetails">
            Settle Up record on <strong>${formatDate(exp.date)}</strong>
          </span>
        </div>
      `;
      
      metaHTML = `
        <div class="expense-amount-meta">
          <span class="expense-amount-val" style="color: var(--color-success);">${currency}${amt}</span>
        </div>
      `;
    } else {
      // Regular expense row styling
      badgeHTML = `
        <div class="expense-cat-badge">
          <i data-lucide="receipt"></i>
        </div>
      `;
      
      detailsHTML = `
        <div class="expense-details">
          <span class="expense-desc">${escapeHTML(exp.description)}</span>
          <span class="expense-subdetails">
            Paid by <strong>${escapeHTML(payerName)}</strong> on <strong>${formatDate(exp.date)}</strong>
          </span>
        </div>
      `;
      
      const splitees = Object.keys(exp.splitDetails || {}).length;
      
      metaHTML = `
        <div class="expense-split-preview">
          Split <span class="expense-split-type">${exp.splitType}</span> <br>
          among <strong>${splitees} member${splitees > 1 ? 's' : ''}</strong>
        </div>
        <div class="expense-amount-meta">
          <span class="expense-amount-val">${currency}${amt}</span>
        </div>
      `;
    }
    
    // Action buttons
    const actionsHTML = exp.isSettlement
      ? `
        <button class="btn-action-round danger btn-delete-expense" data-id="${exp.id}" title="Delete Payment Record">
          <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i>
        </button>
      `
      : `
        <button class="btn-action-round btn-edit-expense" data-id="${exp.id}" title="Edit Expense">
          <i data-lucide="edit-2" style="width: 13px; height: 13px;"></i>
        </button>
        <button class="btn-action-round danger btn-delete-expense" data-id="${exp.id}" title="Delete Expense">
          <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i>
        </button>
      `;
      
    div.innerHTML = `
      ${badgeHTML}
      ${detailsHTML}
      ${metaHTML}
      <div class="expense-item-actions">
        ${actionsHTML}
      </div>
    `;
    
    if (!exp.isSettlement) {
      div.querySelector('.btn-edit-expense').addEventListener('click', () => openExpenseModal(exp.id));
    }
    
    div.querySelector('.btn-delete-expense').addEventListener('click', () => deleteExpense(exp.id));
    
    feed.appendChild(div);
  });
  
  lucide.createIcons();
}

function populateMemberDropdowns() {
  const payerSelect = document.getElementById('expense-payer');
  const filterMember = document.getElementById('filter-member');
  
  const savedPayer = payerSelect.value;
  const savedFilter = filterMember.value;
  
  payerSelect.innerHTML = '';
  filterMember.innerHTML = '<option value="all">All Members</option>';
  
  state.members.forEach(m => {
    const optPayer = document.createElement('option');
    optPayer.value = m.id;
    optPayer.textContent = m.name;
    payerSelect.appendChild(optPayer);
    
    const optFilter = document.createElement('option');
    optFilter.value = m.id;
    optFilter.textContent = m.name;
    filterMember.appendChild(optFilter);
  });
  
  if (savedPayer && state.members.some(m => m.id === savedPayer)) {
    payerSelect.value = savedPayer;
  }
  if (savedFilter && (savedFilter === 'all' || state.members.some(m => m.id === savedFilter))) {
    filterMember.value = savedFilter;
  }
}

// ==========================================================================
// MEMBER ACTION CRUDS
// ==========================================================================

function setupMemberModal() {
  const modal = document.getElementById('modal-member');
  const form = document.getElementById('member-form');
  
  document.getElementById('btn-add-member').addEventListener('click', () => openMemberModal());
  document.getElementById('btn-add-member-empty').addEventListener('click', () => openMemberModal());
  
  modal.querySelectorAll('.btn-close-modal, .btn-close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('active'));
  });
  
  const dots = form.querySelectorAll('.color-dot');
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      dots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
    });
  });
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = document.getElementById('edit-member-id').value;
    const name = document.getElementById('member-name').value.trim();
    const activeDot = form.querySelector('.color-dot.active');
    const colorClass = activeDot ? activeDot.dataset.color : 'accent-purple';
    
    if (!name) return;
    
    if (id) {
      const m = state.members.find(member => member.id === id);
      if (m) {
        m.name = name;
        m.colorClass = colorClass;
        showToast(`Member renamed to ${name}`, 'success');
      }
    } else {
      const newId = 'mem-' + Date.now();
      state.members.push({ id: newId, name, colorClass });
      showToast(`${name} added!`, 'success');
    }
    
    saveStateToLocalStorage();
    renderApp();
    modal.classList.remove('active');
  });
}

function openMemberModal(memberId = null) {
  const modal = document.getElementById('modal-member');
  const form = document.getElementById('member-form');
  const title = document.getElementById('member-modal-title');
  
  form.reset();
  
  form.querySelectorAll('.color-dot').forEach(dot => {
    dot.classList.remove('active');
    if (dot.dataset.color === 'accent-purple') dot.classList.add('active');
  });
  
  if (memberId) {
    const member = state.members.find(m => m.id === memberId);
    if (!member) return;
    
    title.textContent = 'Edit Member Profile';
    document.getElementById('edit-member-id').value = member.id;
    document.getElementById('member-name').value = member.name;
    
    form.querySelectorAll('.color-dot').forEach(dot => {
      dot.classList.remove('active');
      if (dot.dataset.color === member.colorClass) dot.classList.add('active');
    });
  } else {
    title.textContent = 'Add Group Member';
    document.getElementById('edit-member-id').value = '';
  }
  
  modal.classList.add('active');
  document.getElementById('member-name').focus();
}

function deleteMember(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;
  
  const isPayer = state.expenses.some(e => e.payerId === memberId);
  const isParticipant = state.expenses.some(e => e.splitDetails && e.splitDetails[memberId] !== undefined);
  
  if (isPayer || isParticipant) {
    if (confirm(`Remove ${member.name}? This will delete all expenses and payments associated with them.`)) {
      state.expenses = state.expenses.filter(e => e.payerId !== memberId && !(e.splitDetails && e.splitDetails[memberId] !== undefined));
      state.members = state.members.filter(m => m.id !== memberId);
      showToast(`${member.name} and associated transaction logs deleted.`, 'info');
    } else {
      return;
    }
  } else {
    state.members = state.members.filter(m => m.id !== memberId);
    showToast(`${member.name} removed.`, 'success');
  }
  
  saveStateToLocalStorage();
  renderApp();
}

// ==========================================================================
// EXPENSE ACTION CRUDS
// ==========================================================================

function setupExpenseModal() {
  const modal = document.getElementById('modal-expense');
  const form = document.getElementById('expense-form');
  
  modal.querySelectorAll('.btn-close-modal, .btn-close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('active'));
  });
  
  const tabs = modal.querySelectorAll('.split-tab');
  const panes = modal.querySelectorAll('.split-pane');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(`pane-${tab.dataset.split}`).classList.add('active');
      validateAndRenderSplitPreviews();
    });
  });
  
  document.getElementById('expense-amount').addEventListener('input', () => {
    validateAndRenderSplitPreviews();
  });
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const activeTab = modal.querySelector('.split-tab.active').dataset.split;
    const amount = parseFloat(document.getElementById('expense-amount').value);
    
    if (isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid amount.', 'error');
      return;
    }
    
    const splitDetails = getSplitDetailsFromUI(activeTab, amount);
    if (!splitDetails) return;
    
    const id = document.getElementById('edit-expense-id').value;
    const description = document.getElementById('expense-desc').value.trim();
    const payerId = document.getElementById('expense-payer').value;
    const date = document.getElementById('expense-date').value;
    
    if (!description || !payerId || !date) {
      showToast('Please complete all form fields.', 'error');
      return;
    }
    
    if (id) {
      const exp = state.expenses.find(e => e.id === id);
      if (exp) {
        exp.description = description;
        exp.amount = amount;
        exp.payerId = payerId;
        exp.date = date;
        exp.splitType = activeTab;
        exp.splitDetails = splitDetails;
        showToast('Expense updated!', 'success');
      }
    } else {
      const newId = 'exp-' + Date.now();
      state.expenses.push({
        id: newId,
        description,
        amount,
        payerId,
        date,
        splitType: activeTab,
        splitDetails
      });
      showToast('Expense added!', 'success');
      
      // Auto switch to expenses tab so user sees their new addition
      setTimeout(() => switchTab('expenses'), 200);
    }
    
    saveStateToLocalStorage();
    renderApp();
    modal.classList.remove('active');
  });
}

function openExpenseModal(expenseId = null) {
  const modal = document.getElementById('modal-expense');
  const form = document.getElementById('expense-form');
  const title = document.getElementById('expense-modal-title');
  const saveBtn = document.getElementById('btn-save-expense');
  
  if (state.members.length === 0) {
    showToast('Add group members first!', 'error');
    openMemberModal();
    return;
  }
  
  form.reset();
  
  document.getElementById('expense-date').value = new Date().toISOString().split('T')[0];
  
  modal.querySelectorAll('.split-tab').forEach(t => t.classList.remove('active'));
  modal.querySelector('[data-split="equal"]').classList.add('active');
  modal.querySelectorAll('.split-pane').forEach(p => p.classList.remove('active'));
  document.getElementById('pane-equal').classList.add('active');
  
  if (expenseId) {
    const exp = state.expenses.find(e => e.id === expenseId);
    if (!exp) return;
    
    title.textContent = 'Edit Expense Log';
    saveBtn.textContent = 'Save Changes';
    
    document.getElementById('edit-expense-id').value = exp.id;
    document.getElementById('expense-desc').value = exp.description;
    document.getElementById('expense-amount').value = exp.amount;
    document.getElementById('expense-payer').value = exp.payerId;
    document.getElementById('expense-date').value = exp.date;
    
    modal.querySelectorAll('.split-tab').forEach(t => t.classList.remove('active'));
    modal.querySelector(`[data-split="${exp.splitType}"]`).classList.add('active');
    modal.querySelectorAll('.split-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`pane-${exp.splitType}`).classList.add('active');
    
    setupSplitPanesHTML(exp.splitType, exp.splitDetails);
  } else {
    title.textContent = 'Log New Expense';
    saveBtn.textContent = 'Add Expense';
    document.getElementById('edit-expense-id').value = '';
    setupSplitPanesHTML('equal', null);
  }
  
  validateAndRenderSplitPreviews();
  modal.classList.add('active');
  document.getElementById('expense-desc').focus();
}

function deleteExpense(expenseId) {
  const exp = state.expenses.find(e => e.id === expenseId);
  if (!exp) return;
  
  const text = exp.isSettlement 
    ? `Delete payment record of ₹${exp.amount}? Outstanding debts will be restored.`
    : `Delete expense "${exp.description}"?`;
    
  if (confirm(text)) {
    state.expenses = state.expenses.filter(e => e.id !== expenseId);
    showToast('Record deleted.', 'info');
    saveStateToLocalStorage();
    renderApp();
  }
}

function setupSplitPanesHTML(currentSplitType, valuesMap) {
  const equalGrid = document.getElementById('equal-members-grid');
  const unequalGrid = document.getElementById('unequal-members-grid');
  const percentageGrid = document.getElementById('percentage-members-grid');
  
  equalGrid.innerHTML = '';
  unequalGrid.innerHTML = '';
  percentageGrid.innerHTML = '';
  
  state.members.forEach(m => {
    // 1. Equal Split Checkbox list
    const isChecked = valuesMap ? (valuesMap[m.id] !== undefined) : true;
    const label = document.createElement('label');
    label.className = 'checkbox-label';
    label.innerHTML = `
      <input type="checkbox" class="chk-split-equal" data-id="${m.id}" ${isChecked ? 'checked' : ''}>
      <span>${escapeHTML(m.name)}</span>
    `;
    label.querySelector('input').addEventListener('change', () => validateAndRenderSplitPreviews());
    equalGrid.appendChild(label);
    
    // 2. Unequal Split input row
    let uVal = '';
    if (valuesMap && valuesMap[m.id] !== undefined) uVal = valuesMap[m.id];
    const uRow = document.createElement('div');
    uRow.className = 'member-split-row';
    uRow.innerHTML = `
      <span class="split-row-name">${escapeHTML(m.name)}</span>
      <div></div>
      <div class="split-row-input-wrapper">
        <span>₹</span>
        <input type="number" class="txt-split-unequal" data-id="${m.id}" step="0.01" min="0" placeholder="0.00" value="${uVal}">
      </div>
    `;
    uRow.querySelector('input').addEventListener('input', () => validateAndRenderSplitPreviews());
    unequalGrid.appendChild(uRow);
    
    // 3. Percentage Split input row
    let pVal = '';
    if (valuesMap) {
      const amt = parseFloat(document.getElementById('expense-amount').value) || 0;
      if (amt > 0 && valuesMap[m.id] !== undefined) {
        pVal = Math.round((valuesMap[m.id] / amt) * 100);
      }
    }
    const pRow = document.createElement('div');
    pRow.className = 'member-split-row';
    pRow.innerHTML = `
      <span class="split-row-name">${escapeHTML(m.name)}</span>
      <div></div>
      <div class="split-row-input-wrapper percent">
        <input type="number" class="txt-split-percent" data-id="${m.id}" min="0" max="100" placeholder="0" value="${pVal}">
        <span>%</span>
      </div>
    `;
    pRow.querySelector('input').addEventListener('input', () => validateAndRenderSplitPreviews());
    percentageGrid.appendChild(pRow);
  });
}

function validateAndRenderSplitPreviews() {
  const amount = parseFloat(document.getElementById('expense-amount').value) || 0;
  const activeTab = document.querySelector('.split-tab.active').dataset.split;
  const saveBtn = document.getElementById('btn-save-expense');
  const currency = state.settings.currency || '₹';
  
  document.getElementById('unequal-target-sum').textContent = `${currency}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  
  const unequalValidation = document.getElementById('unequal-validation');
  const percentageValidation = document.getElementById('percentage-validation');
  
  unequalValidation.classList.remove('error');
  percentageValidation.classList.remove('error');
  saveBtn.removeAttribute('disabled');
  
  if (activeTab === 'equal') {
    const count = document.querySelectorAll('.chk-split-equal:checked').length;
    if (count === 0) saveBtn.setAttribute('disabled', 'true');
  } 
  else if (activeTab === 'unequal') {
    let sum = 0;
    document.querySelectorAll('.txt-split-unequal').forEach(inp => {
      sum += parseFloat(inp.value) || 0;
    });
    
    const diff = Math.abs(amount - sum);
    if (diff > 0.02) {
      unequalValidation.classList.add('error');
      document.getElementById('unequal-diff').textContent = `${currency}${diff.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
      saveBtn.setAttribute('disabled', 'true');
    }
  } 
  else if (activeTab === 'percentage') {
    let sumPct = 0;
    document.querySelectorAll('.txt-split-percent').forEach(inp => {
      sumPct += parseInt(inp.value) || 0;
    });
    
    if (sumPct !== 100 && sumPct !== 0) {
      percentageValidation.classList.add('error');
      document.getElementById('percentage-current').textContent = `${sumPct}%`;
      document.getElementById('percentage-diff').textContent = `${Math.abs(100 - sumPct)}%`;
      saveBtn.setAttribute('disabled', 'true');
    } else if (sumPct === 0 && amount > 0) {
      saveBtn.setAttribute('disabled', 'true');
    }
  }
}

function getSplitDetailsFromUI(splitType, totalAmount) {
  const details = {};
  
  if (splitType === 'equal') {
    const checkboxes = document.querySelectorAll('.chk-split-equal:checked');
    if (checkboxes.length === 0) {
      showToast('Select who is sharing this expense.', 'error');
      return null;
    }
    
    const count = checkboxes.length;
    const baseShare = Math.floor((totalAmount / count) * 100) / 100;
    let remainder = Math.round((totalAmount - (baseShare * count)) * 100) / 100;
    
    checkboxes.forEach((cb, idx) => {
      const memId = cb.dataset.id;
      details[memId] = baseShare + (idx < Math.round(remainder * 100) ? 0.01 : 0);
    });
    
    return details;
  } 
  else if (splitType === 'unequal') {
    let sum = 0;
    document.querySelectorAll('.txt-split-unequal').forEach(inp => {
      const val = parseFloat(inp.value) || 0;
      if (val > 0) {
        details[inp.dataset.id] = val;
        sum += val;
      }
    });
    
    const diff = Math.abs(totalAmount - sum);
    if (diff > 0.02) {
      showToast(`Amounts sum must equal expense total.`, 'error');
      return null;
    }
    return details;
  } 
  else if (splitType === 'percentage') {
    let sumPct = 0;
    const inputs = document.querySelectorAll('.txt-split-percent');
    inputs.forEach(inp => {
      sumPct += parseInt(inp.value) || 0;
    });
    
    if (sumPct !== 100) {
      showToast('Percentages total must sum up to exactly 100%.', 'error');
      return null;
    }
    
    let allocatedTotal = 0;
    const activeInps = Array.from(inputs).filter(i => (parseInt(i.value) || 0) > 0);
    
    activeInps.forEach((inp, idx) => {
      const pct = parseInt(inp.value);
      const memId = inp.dataset.id;
      
      if (idx === activeInps.length - 1) {
        details[memId] = Number((totalAmount - allocatedTotal).toFixed(2));
      } else {
        const val = Number(((pct / 100) * totalAmount).toFixed(2));
        details[memId] = val;
        allocatedTotal += val;
      }
    });
    
    return details;
  }
  
  return null;
}

// ==========================================================================
// SETTLEMENT MODAL ACTIONS
// ==========================================================================

function setupSettleModal() {
  const modal = document.getElementById('modal-settle');
  const form = document.getElementById('settle-form');
  
  modal.querySelectorAll('.btn-close-modal, .btn-close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('active'));
  });
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const fromId = document.getElementById('settle-from-id').value;
    const toId = document.getElementById('settle-to-id').value;
    const amount = parseFloat(document.getElementById('settle-amount').value);
    
    if (isNaN(amount) || amount <= 0) {
      showToast('Enter a valid settlement amount.', 'error');
      return;
    }
    
    const payer = state.members.find(m => m.id === fromId);
    const receiver = state.members.find(m => m.id === toId);
    
    if (!payer || !receiver) return;
    
    // Create Settle Up expense entry (payer paid amount, receiver owes payer amount)
    const newId = 'exp-' + Date.now();
    state.expenses.push({
      id: newId,
      description: `${payer.name} paid ${receiver.name}`,
      amount: amount,
      payerId: fromId,
      date: new Date().toISOString().split('T')[0],
      splitType: 'unequal',
      splitDetails: { [toId]: amount },
      isSettlement: true
    });
    
    showToast(`Recorded payment of ₹${amount.toFixed(2)}`, 'success');
    saveStateToLocalStorage();
    renderApp();
    modal.classList.remove('active');
    
    // Auto switch to home / dashboard tab to see updated balances
    setTimeout(() => switchTab('dashboard'), 200);
  });
}

function openSettleModal(fromId, toId, maxAmount) {
  const modal = document.getElementById('modal-settle');
  const currency = state.settings.currency || '₹';
  
  const payer = state.members.find(m => m.id === fromId);
  const receiver = state.members.find(m => m.id === toId);
  
  if (!payer || !receiver) return;
  
  document.getElementById('settle-from-avatar').textContent = getInitials(payer.name);
  document.getElementById('settle-from-name').textContent = payer.name;
  document.getElementById('settle-from-avatar').className = `settle-member-avatar ${payer.colorClass}`;
  
  document.getElementById('settle-to-avatar').textContent = getInitials(receiver.name);
  document.getElementById('settle-to-name').textContent = receiver.name;
  document.getElementById('settle-to-avatar').className = `settle-member-avatar ${receiver.colorClass}`;
  
  document.getElementById('settle-from-id').value = fromId;
  document.getElementById('settle-to-id').value = toId;
  document.getElementById('settle-amount').value = maxAmount.toFixed(2);
  document.getElementById('settle-max-suggestion').textContent = `Payoff suggestion: ${currency}${maxAmount.toFixed(2)}`;
  
  modal.classList.add('active');
  document.getElementById('settle-amount').focus();
}

// ==========================================================================
// FILTERS & CONFIG
// ==========================================================================

function setupFilters() {
  document.getElementById('expense-search').addEventListener('input', () => renderExpenseFeed());
  document.getElementById('filter-member').addEventListener('change', () => renderExpenseFeed());
}

function setupThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  btn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    state.settings.theme = next;
    saveStateToLocalStorage();
  });
}

// ==========================================================================
// UTILITIES
// ==========================================================================

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
