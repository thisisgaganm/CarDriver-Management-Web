const app = document.getElementById('app');

const state = {
  token: localStorage.getItem('token') || '',
  user: null,
  activePage: 'dashboard',
  dashboard: {},
  holders: [],
  entries: [],
  settings: {},
  settlement: null,
  selectedDriver: '',
  theme: localStorage.getItem('app-theme') || 'light',
  primaryColor: localStorage.getItem('app-primary-color') || '#1565C0'
};

const applyTheme = (theme = state.theme, primaryColor = state.primaryColor) => {
  state.theme = theme;
  state.primaryColor = primaryColor;
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.setProperty('--primary', primaryColor);
  document.documentElement.style.setProperty('--secondary', theme === 'dark' ? '#64b5f6' : '#42A5F5');
  localStorage.setItem('app-theme', theme);
  localStorage.setItem('app-primary-color', primaryColor);
};

const api = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (options.body && typeof options.body === 'object') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const response = await fetch(`/api${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
};

const renderApp = () => {
  applyTheme(state.theme, state.primaryColor);

  if (!state.token) {
    app.innerHTML = `
      <div class="auth-shell">
        <div class="auth-card">
          <h1>Cab Driver Account Manager Pro</h1>
          <p>Modern daily earnings and expense manager for cab drivers.</p>
          <div class="auth-tabs">
            <button id="show-login" class="btn btn-primary">Login</button>
            <button id="show-register" class="btn">Register</button>
          </div>
          <form id="auth-form" class="card">
            <div class="form-grid">
              <label class="hidden" id="name-group">Name<input id="name" placeholder="Full name" /></label>
              <label>Email<input id="email" type="email" placeholder="Email" /></label>
              <label>Password<input id="password" type="password" placeholder="Password" /></label>
              <label class="hidden" id="remember-group"><input id="rememberMe" type="checkbox" /> Remember me</label>
            </div>
            <button class="btn btn-success" type="submit">Continue</button>
          </form>
        </div>
      </div>
    `;
    attachAuthEvents();
    return;
  }

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="logo"><i class="fa-solid fa-taxi"></i> Cab Driver Pro</div>
        <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Toggle navigation"><i class="fa-solid fa-bars"></i></button>
        <div class="nav-links">
          <button class="nav-btn active" data-page="dashboard"><i class="fa-solid fa-gauge-high"></i> Dashboard</button>
          <button class="nav-btn" data-page="holders"><i class="fa-solid fa-users"></i> Account Holders</button>
          <button class="nav-btn" data-page="entries"><i class="fa-solid fa-file-invoice-dollar"></i> Daily Entry</button>
          <button class="nav-btn" data-page="settlement"><i class="fa-solid fa-chart-pie"></i> Settlement</button>
          <button class="nav-btn" data-page="reports"><i class="fa-solid fa-chart-line"></i> Reports</button>
          <button class="nav-btn" data-page="settings"><i class="fa-solid fa-gear"></i> Settings</button>
          <button id="logout-btn" class="nav-btn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
        </div>
      </aside>
      <main class="main-panel">
        <header class="topbar">
          <div>
            <h2 id="page-title">Dashboard</h2>
            <div id="live-clock"></div>
          </div>
          <div><strong>${state.user?.name || ''}</strong></div>
        </header>
        <section id="dashboard-page" class="page active"></section>
        <section id="holders-page" class="page"></section>
        <section id="entries-page" class="page"></section>
        <section id="settlement-page" class="page"></section>
        <section id="reports-page" class="page"></section>
        <section id="settings-page" class="page"></section>
      </main>
    </div>
    <div class="toast" id="toast"></div>
  `;
  attachShellEvents();
  loadDashboard();
};

const showToast = (message) => {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.style.display = 'block';
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => { toast.style.display = 'none'; }, 2200);
};

const attachAuthEvents = () => {
  const showLogin = document.getElementById('show-login');
  const showRegister = document.getElementById('show-register');
  const nameGroup = document.getElementById('name-group');
  const rememberGroup = document.getElementById('remember-group');
  const authForm = document.getElementById('auth-form');
  let mode = 'login';

  const setMode = (nextMode) => {
    mode = nextMode;
    nameGroup.classList.toggle('hidden', mode === 'login');
    rememberGroup.classList.toggle('hidden', mode === 'login');
    showLogin.classList.toggle('btn-primary', mode === 'login');
    showRegister.classList.toggle('btn-primary', mode === 'register');
  };

  showLogin.addEventListener('click', () => setMode('login'));
  showRegister.addEventListener('click', () => setMode('register'));

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = {
      email: document.getElementById('email').value,
      password: document.getElementById('password').value,
      rememberMe: document.getElementById('rememberMe')?.checked || false
    };
    if (mode === 'register') payload.name = document.getElementById('name').value;
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const response = await api(endpoint, { method: 'POST', body: payload });
      state.token = response.token;
      state.user = response.user;
      localStorage.setItem('token', response.token);
      renderApp();
    } catch (error) {
      showToast(error.message);
    }
  });
};

const attachShellEvents = () => {
  const sidebar = document.getElementById('sidebar');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');

  const closeMobileMenu = () => {
    if (window.innerWidth <= 600 && sidebar) sidebar.classList.remove('open');
  };

  mobileMenuBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
  });

  document.querySelectorAll('.nav-btn').forEach((button) => {
    button.addEventListener('click', () => {
      state.activePage = button.dataset.page;
      document.querySelectorAll('.nav-btn').forEach((btn) => btn.classList.remove('active'));
      button.classList.add('active');
      document.querySelectorAll('.page').forEach((page) => page.classList.remove('active'));
      document.getElementById(`${state.activePage}-page`).classList.add('active');
      document.getElementById('page-title').textContent = button.textContent.trim();
      if (state.activePage === 'dashboard') loadDashboard();
      if (state.activePage === 'holders') loadHolders();
      if (state.activePage === 'entries') loadEntries();
      if (state.activePage === 'settlement') loadSettlement();
      if (state.activePage === 'reports') loadReports();
      if (state.activePage === 'settings') loadSettings();
      closeMobileMenu();
    });
  });
  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('token');
    state.token = '';
    state.user = null;
    renderApp();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 600) sidebar?.classList.remove('open');
  });
  setInterval(() => {
    const clock = document.getElementById('live-clock');
    if (clock) clock.textContent = new Date().toLocaleString();
  }, 1000);
};

const loadDashboard = async () => {
  try {
    const [summary, recentEntries, holders] = await Promise.all([
      api('/daily-entries/summary'),
      api('/daily-entries/recent'),
      api('/account-holders')
    ]);
    state.dashboard = summary;
    state.entries = recentEntries;
    state.holders = holders.holders || [];
    document.getElementById('dashboard-page').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card" data-aos="fade-up"><div>Today's Income</div><div class="value">₹${summary.todayIncome.toFixed(2)}</div></div>
        <div class="stat-card" data-aos="fade-up"><div>Today's Expenses</div><div class="value">₹${summary.todayExpenses.toFixed(2)}</div></div>
        <div class="stat-card" data-aos="fade-up"><div>Today's Net Profit</div><div class="value">₹${summary.todayProfit.toFixed(2)}</div></div>
        <div class="stat-card" data-aos="fade-up"><div>Total Drivers</div><div class="value">${summary.totalDrivers}</div></div>
      </div>
      <div class="grid" style="grid-template-columns: 2fr 1fr;">
        <div class="card">
          <h3>Quick Add</h3>
          <form id="quick-entry-form" class="form-grid">
            <label>Driver<select id="holder-select">${state.holders.map((holder) => `<option value="${holder._id}">${holder.name}</option>`).join('')}</select></label>
            <label>Date<input id="entry-date" type="date" /></label>
            <label>Ola Income<input id="ola" type="number" value="0" /></label>
            <label>Uber Income<input id="uber" type="number" value="0" /></label>
            <label>Diesel<input id="diesel" type="number" value="0" /></label>
            <label>Platform Fees<input id="fees" type="number" value="0" /></label>
            <button class="btn btn-success" type="submit">Save Entry</button>
          </form>
        </div>
        <div class="card">
          <h3>Recent Entries</h3>
          <div class="table-wrap">
            <table>
              <tbody>${recentEntries.map((entry) => `<tr><td>${entry.accountHolder?.name || 'Driver'}</td><td>₹${((entry.income?.ola || 0) + (entry.income?.uber || 0)).toFixed(2)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    document.getElementById('quick-entry-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await api('/daily-entries', { method: 'POST', body: {
          accountHolder: document.getElementById('holder-select').value,
          date: document.getElementById('entry-date').value || new Date().toISOString().slice(0, 10),
          income: {
            ola: Number(document.getElementById('ola').value || 0),
            uber: Number(document.getElementById('uber').value || 0),
            rapido: 0,
            nammaYatri: 0,
            company: 0,
            personal: 0
          },
          expenses: {
            diesel: Number(document.getElementById('diesel').value || 0),
            platformFees: Number(document.getElementById('fees').value || 0),
            toll: 0,
            rent: 0,
            maintenance: 0,
            parking: 0,
            other: 0
          },
          workStartTime: '00:00',
          workEndTime: '00:00',
          kilometersDriven: 0,
          fuelFilled: 0,
          mileage: 0,
          notes: ''
        }});
        showToast('Entry saved successfully');
        loadDashboard();
      } catch (error) {
        showToast(error.message);
      }
    });
    AOS.init();
  } catch (error) {
    showToast(error.message);
  }
};

const loadHolders = async () => {
  try {
    const data = await api('/account-holders');
    state.holders = data.holders || [];
    document.getElementById('holders-page').innerHTML = `
      <div class="card">
        <h3>Account Holders</h3>
        <form id="holder-form" class="form-grid">
          <label>Name<input id="holder-name" required /></label>
          <label>Mobile<input id="holder-mobile" required /></label>
          <label>Vehicle Number<input id="holder-vehicle" required /></label>
          <label>Vehicle Model<input id="holder-model" /></label>
          <label>Driver ID<input id="holder-driver-id" /></label>
          <label>License Number<input id="holder-license" /></label>
          <label>Status<select id="holder-status"><option>Active</option><option>Inactive</option><option>Pending</option></select></label>
          <label>Joining Date<input id="holder-date" type="date" /></label>
          <label style="grid-column: 1 / -1;">Notes<textarea id="holder-notes"></textarea></label>
          <button class="btn btn-primary" type="submit">Add Holder</button>
        </form>
        <div class="table-wrap" style="margin-top:16px;">
          <table>
            <thead><tr><th>Name</th><th>Mobile</th><th>Vehicle</th><th>Status</th></tr></thead>
            <tbody>${state.holders.map((holder) => `<tr><td>${holder.name}</td><td>${holder.mobileNumber}</td><td>${holder.vehicleNumber}</td><td>${holder.status}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('holder-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await api('/account-holders', { method: 'POST', body: {
          name: document.getElementById('holder-name').value,
          mobileNumber: document.getElementById('holder-mobile').value,
          vehicleNumber: document.getElementById('holder-vehicle').value,
          vehicleModel: document.getElementById('holder-model').value,
          driverId: document.getElementById('holder-driver-id').value,
          licenseNumber: document.getElementById('holder-license').value,
          joiningDate: document.getElementById('holder-date').value,
          status: document.getElementById('holder-status').value,
          notes: document.getElementById('holder-notes').value
        }});
        showToast('Account holder added');
        loadHolders();
      } catch (error) {
        showToast(error.message);
      }
    });
  } catch (error) {
    showToast(error.message);
  }
};

const loadEntries = async () => {
  try {
    const [data, holderData] = await Promise.all([api('/daily-entries'), api('/account-holders')]);
    state.holders = holderData.holders || [];
    document.getElementById('entries-page').innerHTML = `
      <div class="card">
        <h3>Daily Entry</h3>
        <form id="entry-form" class="form-grid">
          <label>Account Holder<select id="entry-holder">${state.holders.map((holder) => `<option value="${holder._id}">${holder.name}</option>`).join('')}</select></label>
          <label>Date<input id="entry-date-input" type="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
          <label>Ola Income<input id="entry-ola" type="number" value="0" /></label>
          <label>Uber Income<input id="entry-uber" type="number" value="0" /></label>
          <label>Rapido Income<input id="entry-rapido" type="number" value="0" /></label>
          <label>Namma Yatri Income<input id="entry-namma" type="number" value="0" /></label>
          <label>Company Income<input id="entry-company" type="number" value="0" /></label>
          <label>Personal Income<input id="entry-personal" type="number" value="0" /></label>
          <label>Diesel<input id="entry-diesel" type="number" value="0" /></label>
          <label>Platform Fees<input id="entry-fees" type="number" value="0" /></label>
          <label>Toll Charges<input id="entry-toll" type="number" value="0" /></label>
          <label>Car Rent<input id="entry-rent" type="number" value="0" /></label>
          <label>Maintenance<input id="entry-maintenance" type="number" value="0" /></label>
          <label>Parking<input id="entry-parking" type="number" value="0" /></label>
          <label>Other Expenses<input id="entry-other" type="number" value="0" /></label>
          <label>Work Start<input id="entry-start" type="time" /></label>
          <label>Work End<input id="entry-end" type="time" /></label>
          <label>Kilometers Driven<input id="entry-km" type="number" value="0" /></label>
          <label>Fuel Filled<input id="entry-fuel" type="number" value="0" /></label>
          <label>Mileage<input id="entry-mileage" type="number" value="0" /></label>
          <label style="grid-column: 1 / -1;">Notes<textarea id="entry-notes"></textarea></label>
          <button class="btn btn-success" type="submit">Save Entry</button>
        </form>
      </div>
    `;
    document.getElementById('entry-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await api('/daily-entries', { method: 'POST', body: {
          accountHolder: document.getElementById('entry-holder').value,
          date: document.getElementById('entry-date-input').value,
          income: {
            ola: Number(document.getElementById('entry-ola').value || 0),
            uber: Number(document.getElementById('entry-uber').value || 0),
            rapido: Number(document.getElementById('entry-rapido').value || 0),
            nammaYatri: Number(document.getElementById('entry-namma').value || 0),
            company: Number(document.getElementById('entry-company').value || 0),
            personal: Number(document.getElementById('entry-personal').value || 0)
          },
          expenses: {
            diesel: Number(document.getElementById('entry-diesel').value || 0),
            platformFees: Number(document.getElementById('entry-fees').value || 0),
            toll: Number(document.getElementById('entry-toll').value || 0),
            rent: Number(document.getElementById('entry-rent').value || 0),
            maintenance: Number(document.getElementById('entry-maintenance').value || 0),
            parking: Number(document.getElementById('entry-parking').value || 0),
            other: Number(document.getElementById('entry-other').value || 0)
          },
          workStartTime: document.getElementById('entry-start').value,
          workEndTime: document.getElementById('entry-end').value,
          kilometersDriven: Number(document.getElementById('entry-km').value || 0),
          fuelFilled: Number(document.getElementById('entry-fuel').value || 0),
          mileage: Number(document.getElementById('entry-mileage').value || 0),
          notes: document.getElementById('entry-notes').value
        }});
        showToast('Entry saved successfully');
        loadEntries();
      } catch (error) {
        showToast(error.message);
      }
    });
  } catch (error) {
    showToast(error.message);
  }
};

const loadSettlement = async () => {
  try {
    const drivers = await api('/reports/drivers');
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('settlement-page').innerHTML = `
      <div class="card">
        <h3>Settlement Report</h3>
        <div class="form-grid">
          <label>Driver<select id="settlement-driver"><option value="">All Drivers</option>${drivers.map((driver) => `<option value="${driver._id}">${driver.name} (${driver.vehicleNumber})</option>`).join('')}</select></label>
          <label>Start Date<input id="settlement-start" type="date" value="${today}" /></label>
          <label>End Date<input id="settlement-end" type="date" value="${today}" /></label>
          <button id="generate-settlement" class="btn btn-primary">Generate</button>
        </div>
        <div id="settlement-result"></div>
      </div>
    `;

    const destroySettlementCharts = () => {
      if (window.settlementCharts) {
        Object.values(window.settlementCharts).forEach((chart) => chart && chart.destroy && chart.destroy());
      }
      window.settlementCharts = {};
    };

    const renderSettlementChart = (entries) => {
      destroySettlementCharts();
      const byDate = {};
      entries.forEach((entry) => {
        const day = new Date(entry.date).toISOString().slice(0, 10);
        byDate[day] = byDate[day] || { income: 0, profit: 0, expenses: 0 };
        const income = (entry.income?.ola || 0) + (entry.income?.uber || 0) + (entry.income?.rapido || 0) + (entry.income?.nammaYatri || 0) + (entry.income?.company || 0) + (entry.income?.personal || 0);
        const expenses = (entry.expenses?.diesel || 0) + (entry.expenses?.platformFees || 0) + (entry.expenses?.toll || 0) + (entry.expenses?.rent || 0) + (entry.expenses?.maintenance || 0) + (entry.expenses?.parking || 0) + (entry.expenses?.other || 0);
        byDate[day].income += income;
        byDate[day].profit += income - expenses;
        byDate[day].expenses += expenses;
      });

      const labels = Object.keys(byDate).sort();
      const incomeData = labels.map((label) => byDate[label].income);
      const profitData = labels.map((label) => byDate[label].profit);
      const expenseData = labels.map((label) => byDate[label].expenses);

      if (window.Chart) {
        if (document.getElementById('settlement-trend-chart')) {
          const ctx = document.getElementById('settlement-trend-chart').getContext('2d');
          window.settlementCharts.line = new Chart(ctx, {
            type: 'line',
            data: {
              labels,
              datasets: [
                { label: 'Income', data: incomeData, borderColor: '#1565C0', backgroundColor: 'rgba(21,101,192,0.12)', fill: true, tension: 0.35 },
                { label: 'Net Profit', data: profitData, borderColor: '#2E7D32', backgroundColor: 'rgba(46,125,50,0.12)', fill: true, tension: 0.35 }
              ]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'top' } },
              scales: { y: { beginAtZero: true } }
            }
          });
        }

        if (document.getElementById('settlement-expense-chart')) {
          const ctxBar = document.getElementById('settlement-expense-chart').getContext('2d');
          window.settlementCharts.bar = new Chart(ctxBar, {
            type: 'bar',
            data: {
              labels,
              datasets: [{ label: 'Expenses', data: expenseData, backgroundColor: 'rgba(211,54,30,0.7)' }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'top' } },
              scales: { y: { beginAtZero: true } }
            }
          });
        }
      }
    };

    document.getElementById('generate-settlement').addEventListener('click', async () => {
      const startDate = document.getElementById('settlement-start').value;
      const endDate = document.getElementById('settlement-end').value;
      const settlement = await api(`/reports/monthly-settlement?driver=${document.getElementById('settlement-driver').value}&startDate=${startDate}&endDate=${endDate}`);
      state.settlement = settlement;
      document.getElementById('settlement-result').innerHTML = `
        <div class="stats-grid" style="margin-top:16px;">
          <div class="stat-card"><div>Total Income</div><div class="value">₹${settlement.summary.totalIncome.toFixed(2)}</div></div>
          <div class="stat-card"><div>Total Expenses</div><div class="value">₹${settlement.summary.totalExpenses.toFixed(2)}</div></div>
          <div class="stat-card"><div>Net Profit</div><div class="value">₹${settlement.summary.netProfit.toFixed(2)}</div></div>
          <div class="stat-card"><div>Working Days</div><div class="value">${settlement.summary.totalWorkingDays}</div></div>
        </div>
        <div class="card" style="margin-top:16px;">
          <h4>Income Breakdown</h4>
          <p>Ola: ₹${settlement.breakdown.ola.toFixed(2)} | Uber: ₹${settlement.breakdown.uber.toFixed(2)} | Rapido: ₹${settlement.breakdown.rapido.toFixed(2)} | Namma Yatri: ₹${settlement.breakdown.nammaYatri.toFixed(2)} | Company: ₹${settlement.breakdown.company.toFixed(2)} | Personal: ₹${settlement.breakdown.personal.toFixed(2)}</p>
        </div>
        <div class="grid" style="grid-template-columns: 1fr 1fr; gap:16px; margin-top:16px;">
          <div class="card">
            <h4>Daily Income & Profit</h4>
            <div style="height: 260px;">
              <canvas id="settlement-trend-chart"></canvas>
            </div>
          </div>
          <div class="card">
            <h4>Daily Expenses</h4>
            <div style="height: 260px;">
              <canvas id="settlement-expense-chart"></canvas>
            </div>
          </div>
        </div>
      `;
      renderSettlementChart(settlement.entries || []);
    });

    document.getElementById('generate-settlement').click();
  } catch (error) {
    showToast(error.message);
  }
};

const loadReports = async () => {
  try {
    const drivers = await api('/reports/drivers');
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('reports-page').innerHTML = `
      <div class="card">
        <h3>Reports</h3>
        <div class="form-grid">
          <label>Driver<select id="report-driver"><option value="">All Drivers</option>${drivers.map((d) => `<option value="${d._id}">${d.name} (${d.vehicleNumber || ''})</option>`).join('')}</select></label>
          <label>Start Date<input id="report-start" type="date" value="${today}" /></label>
          <label>End Date<input id="report-end" type="date" value="${today}" /></label>
          <label style="align-self:center;"><button id="generate-report" class="btn btn-primary">Generate</button></label>
          <label style="align-self:center;"><button id="export-csv" class="btn">Export CSV</button></label>
          <label style="align-self:center;"><button id="export-pdf" class="btn">Export PDF</button></label>
        </div>
        <div id="report-summary" style="margin-top:16px;"></div>
        <div class="grid" style="grid-template-columns: 1fr; gap:14px; margin-top:12px;">
          <div class="card"><canvas id="chart-earnings" height="120"></canvas></div>
          <div class="card"><canvas id="chart-expenses" height="120"></canvas></div>
          <div class="card"><canvas id="chart-distribution" height="120"></canvas></div>
          <div class="card"><h4>Entries</h4><div id="report-table"></div><div style="margin-top:8px;"><button id="prev-page" class="btn">Prev</button> <span id="page-info"></span> <button id="next-page" class="btn">Next</button></div></div>
        </div>
      </div>
    `;

    const formatCurrency = (v) => `₹${Number(v || 0).toFixed(2)}`;

    const renderSummary = (summary) => {
      document.getElementById('report-summary').innerHTML = `
        <div class="stats-grid">
          <div class="stat-card"><div>Total Income</div><div class="value">${formatCurrency(summary.totalIncome)}</div></div>
          <div class="stat-card"><div>Total Expenses</div><div class="value">${formatCurrency(summary.totalExpenses)}</div></div>
          <div class="stat-card"><div>Net Profit</div><div class="value">${formatCurrency(summary.netProfit)}</div></div>
          <div class="stat-card"><div>Working Days</div><div class="value">${summary.totalWorkingDays}</div></div>
        </div>
      `;
    };

    const pageState = { page: 1, perPage: 15, entries: [] };

    const renderTable = () => {
      const start = (pageState.page - 1) * pageState.perPage;
      const pageEntries = pageState.entries.slice(start, start + pageState.perPage);
      document.getElementById('report-table').innerHTML = `
        <div class="table-wrap"><table><thead><tr><th>Date</th><th>Driver</th><th>Income</th><th>Expenses</th><th>Profit</th><th>Hours</th><th>KM</th></tr></thead><tbody>${pageEntries.map(e => `<tr><td>${new Date(e.date).toLocaleDateString()}</td><td>${e.accountHolder?.name || ''}</td><td>${formatCurrency(e.incomeTotal || 0)}</td><td>${formatCurrency(e.expenseTotal || 0)}</td><td>${formatCurrency((e.incomeTotal || 0) - (e.expenseTotal || 0))}</td><td>${(e.workingHours||0).toFixed(2)}</td><td>${(e.kilometersDriven||0)}</td></tr>`).join('')}</tbody></table></div>
      `;
      document.getElementById('page-info').textContent = `Page ${pageState.page} of ${Math.max(1, Math.ceil(pageState.entries.length / pageState.perPage))}`;
    };

    const destroyCharts = () => {
      if (window.reportCharts) {
        Object.values(window.reportCharts).forEach(c => c && c.destroy && c.destroy());
      }
      window.reportCharts = {};
    };

    const renderCharts = (entries, breakdown) => {
      destroyCharts();
      const byDate = {};
      entries.forEach((e) => {
        const d = new Date(e.date).toISOString().slice(0,10);
        byDate[d] = byDate[d] || { income:0, profit:0 };
        byDate[d].income += (e.incomeTotal||0);
        byDate[d].profit += ((e.incomeTotal||0) - (e.expenseTotal||0));
      });
      const dates = Object.keys(byDate).sort();
      const incomes = dates.map(d => byDate[d].income);
      const profits = dates.map(d => byDate[d].profit);

      if (window.Chart) {
        const ctxE = document.getElementById('chart-earnings').getContext('2d');
        window.reportCharts.earnings = new Chart(ctxE, { type: 'line', data: { labels: dates, datasets: [{ label: 'Income', data: incomes, borderColor: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#1565C0', backgroundColor: 'rgba(21,101,192,0.12)', fill:true }] }, options: { responsive:true } });

        const ctxP = document.getElementById('chart-expenses').getContext('2d');
        const expenseKeys = ['diesel','platformFees','toll','maintenance','parking','rent','other'];
        const expenseValues = expenseKeys.map(k => breakdown[k] || 0);
        window.reportCharts.expenses = new Chart(ctxP, { type: 'bar', data: { labels: expenseKeys, datasets: [{ label: 'Expenses', data: expenseValues, backgroundColor: expenseKeys.map((_,i)=>`rgba(211,54,30,${0.15 + i*0.06})`) }] }, options: { responsive:true } });

        const ctxD = document.getElementById('chart-distribution').getContext('2d');
        const incKeys = ['ola','uber','rapido','nammaYatri','company','personal'];
        const incValues = incKeys.map(k => breakdown[k] || 0);
        window.reportCharts.distribution = new Chart(ctxD, { type: 'pie', data: { labels: incKeys, datasets:[{ data: incValues, backgroundColor: ['#1565C0','#42A5F5','#2E7D32','#F9A825','#D32F2F','#9C27B0'] }] }, options:{ responsive:true } });
      }
    };

    const exportCSV = (entries) => {
      const headers = ['Date','Driver','Ola','Uber','Rapido','NammaYatri','Company','Personal','TotalIncome','Diesel','PlatformFees','Toll','Rent','Maintenance','Parking','Other','TotalExpenses','Profit','Hours','KM'];
      const rows = entries.map(e => {
        const o = e.income || {};
        const ex = e.expenses || {};
        const incomeTotal = e.incomeTotal || ((o.ola||0)+(o.uber||0)+(o.rapido||0)+(o.nammaYatri||0)+(o.company||0)+(o.personal||0));
        const expenseTotal = e.expenseTotal || ((ex.diesel||0)+(ex.platformFees||0)+(ex.toll||0)+(ex.rent||0)+(ex.maintenance||0)+(ex.parking||0)+(ex.other||0));
        return [new Date(e.date).toLocaleDateString(), e.accountHolder?.name || '', o.ola||0, o.uber||0, o.rapido||0, o.nammaYatri||0, o.company||0, o.personal||0, incomeTotal, ex.diesel||0, ex.platformFees||0, ex.toll||0, ex.rent||0, ex.maintenance||0, ex.parking||0, ex.other||0, expenseTotal, (incomeTotal - expenseTotal), e.workingHours||0, e.kilometersDriven||0];
      });
      const csv = [headers.join(','), ...rows.map(r => r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `report_${document.getElementById('report-start').value}_${document.getElementById('report-end').value}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    };

    document.getElementById('generate-report').addEventListener('click', async () => {
      try {
        const start = document.getElementById('report-start').value;
        const end = document.getElementById('report-end').value;
        const driver = document.getElementById('report-driver').value;
        const q = `?${driver ? `driver=${driver}&` : ''}startDate=${start}&endDate=${end}`;
        const res = await api(`/reports/monthly-settlement${q}`);
        renderSummary(res.summary);
        // enrich entries with totals
        const enriched = res.entries.map(e => ({ ...e, incomeTotal: (e.income?.ola||0)+(e.income?.uber||0)+(e.income?.rapido||0)+(e.income?.nammaYatri||0)+(e.income?.company||0)+(e.income?.personal||0), expenseTotal: (e.expenses?.diesel||0)+(e.expenses?.platformFees||0)+(e.expenses?.toll||0)+(e.expenses?.rent||0)+(e.expenses?.maintenance||0)+(e.expenses?.parking||0)+(e.expenses?.other||0) }));
        pageState.entries = enriched;
        pageState.page = 1;
        renderTable();
        renderCharts(enriched, res.breakdown || {});
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('export-csv').addEventListener('click', () => exportCSV(pageState.entries));
    document.getElementById('export-pdf').addEventListener('click', async () => {
      try {
        const start = document.getElementById('report-start').value;
        const end = document.getElementById('report-end').value;
        const driver = document.getElementById('report-driver').value;
        const q = `${driver ? `driver=${driver}&` : ''}startDate=${start}&endDate=${end}`;
        const token = localStorage.getItem('token');
        const r = await fetch(`/api/reports/monthly-pdf?${q}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!r.ok) { const txt = await r.text(); throw new Error(txt || 'Failed to generate PDF'); }
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `report_${start}_${end}.pdf`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      } catch (err) { showToast(err.message); }
    });
    document.getElementById('prev-page').addEventListener('click', () => { if (pageState.page>1) { pageState.page--; renderTable(); } });
    document.getElementById('next-page').addEventListener('click', () => { if (pageState.page * pageState.perPage < pageState.entries.length) { pageState.page++; renderTable(); } });

    // Auto-generate for today's date range on first open
    document.getElementById('generate-report').click();
  } catch (error) {
    showToast(error.message);
  }
};

const loadSettings = async () => {
  try {
    const settings = await api('/settings');
    state.settings = settings;
    state.theme = settings.theme || state.theme;
    state.primaryColor = settings.primaryColor || state.primaryColor;
    applyTheme(state.theme, state.primaryColor);

    document.getElementById('settings-page').innerHTML = `
      <div class="card">
        <h3>Settings</h3>
        <div class="form-grid">
          <label>Theme<select id="theme-select">
            <option value="light" ${state.theme === 'light' ? 'selected' : ''}>Light</option>
            <option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>Dark</option>
          </select></label>
          <label>Primary Color<input id="primary-color" type="color" value="${state.primaryColor}" /></label>
          <button id="save-settings" class="btn btn-primary">Save</button>
        </div>
      </div>
    `;

    document.getElementById('theme-select').addEventListener('change', (event) => {
      applyTheme(event.target.value, state.primaryColor);
    });

    document.getElementById('primary-color').addEventListener('input', (event) => {
      applyTheme(state.theme, event.target.value);
    });

    document.getElementById('save-settings').addEventListener('click', async () => {
      const nextTheme = document.getElementById('theme-select').value;
      const nextColor = document.getElementById('primary-color').value;
      applyTheme(nextTheme, nextColor);
      await api('/settings', { method: 'PUT', body: { theme: nextTheme, primaryColor: nextColor } });
      showToast('Settings updated');
    });
  } catch (error) {
    showToast(error.message);
  }
};

(async () => {
  if (state.token) {
    try {
      const me = await api('/auth/me');
      state.user = me.user;
    } catch (error) {
      localStorage.removeItem('token');
      state.token = '';
    }
  }
  renderApp();
})();
