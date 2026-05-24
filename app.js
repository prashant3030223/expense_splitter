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