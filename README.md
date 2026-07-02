# EquiSplit — Premium Mobile-First Expense Splitter

EquiSplit is a modern, responsive, and gorgeous client-side web application designed to help groups split bills, track shared expenses, and calculate optimal settlements with zero friction. Built using modern **Vanilla HTML5, CSS3, and ES6 JavaScript**, it delivers instant load times and native app responsiveness on mobile screen resolutions.

---

## ✨ Features

- 📱 **Mobile-First UX**: A native-feeling interface optimized for phone dimensions with a sticky bottom navigation tab bar and corner Floating Action Button (FAB).
- 🧬 **Smart Settlement Engine**: Utilizes a greedy balance resolution algorithm to calculate the minimum number of payments required to settle all group debts.
- 💸 **Advanced Split Methods**: Supports three flexible splitting options with real-time numeric validation:
  - **Equally**: Split evenly among selected members.
  - **Unequally**: Allocate precise amounts per member (sum must equal total expense).
  - **Percentage**: Assign split percentages (sum must equal 100%).
- 🌗 **Light & Dark Theme Toggle**: Features smooth transitions between vibrant glassmorphic dark mode and clean light mode.
- 🔒 **Privacy & Offline Access**: All state data is saved entirely user-side in standard `localStorage` (`equisplit_user_state`). No databases, no tracking, and works completely offline.
- ⚡ **Zero Bloat & Dependencies**: Zero framework code, zero bundlers, and zero build commands.

---

## ⚙️ How to Run Locally

You don't need compilation tools or node installations to run EquiSplit. Simply launch a local server and open it:

1. **Clone the repository**:
   ```bash
   git clone https://github.com/prashant3030223/expense_tracker.git
   cd expense_tracker
   ```

2. **Start a local development server**:
   Using Python:
   ```bash
   python3 -m http.server 8000
   ```
   Or Node's `http-server`:
   ```bash
   npx http-server -p 8000
   ```

3. **Open in browser**:
   Navigate to [http://localhost:8000](http://localhost:8000)

---

## 🛠️ Technology Stack

- **Markup**: Semantic HTML5
- **Styling**: Vanilla CSS3 Custom Properties (CSS variables) + Glassmorphism Effects + Media Queries
- **Logic**: Vanilla ES6 JavaScript (LocalStorage API + Greedy Netting Algorithm)
- **Icons**: Lucide Icons CDN Integration
- **Typography**: Google Fonts (Plus Jakarta Sans)
