// SAP S/4HANA Mock ERP - Client Side Controller (SPA)

const App = {
    // Current application state
    state: {
        currentView: 'dashboard',
        stats: {},
        materials: [],
        vendors: [],
        customers: [],
        pos: [],
        sos: [],
        financials: {
            gl_accounts: [],
            journals: [],
            balance_sheet: { assets: [], liabilities: [], equity: [], total_assets: 0, total_liabilities: 0, total_equity: 0 },
            p_and_l: { revenues: [], expenses: [], total_revenue: 0, total_expense: 0, net_income: 0 }
        }
    },

    // Initialization
    async init() {
        this.bindEvents();
        this.initTheme();
        await this.navigate('dashboard');
    },

    // UI Event Binders
    bindEvents() {
        // Navigation links
        document.querySelectorAll('.sap-nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const view = item.getAttribute('data-view');
                if (view) {
                    this.navigate(view);
                }
            });
        });

        // Theme Toggle
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) {
            themeBtn.addEventListener('click', () => this.toggleTheme());
        }

        // Handle clicks on Launchpad tiles dynamically
        document.addEventListener('click', (e) => {
            const tile = e.target.closest('.fiori-tile');
            if (tile) {
                const targetView = tile.getAttribute('data-target');
                if (targetView) {
                    this.navigate(targetView);
                }
            }
        });
    },

    // Theme Management
    initTheme() {
        const savedTheme = localStorage.getItem('s4hana-theme') || 'light';
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            this.updateThemeToggleIcon(true);
        } else {
            document.body.classList.remove('dark-theme');
            this.updateThemeToggleIcon(false);
        }
    },

    toggleTheme() {
        const isDark = document.body.classList.toggle('dark-theme');
        localStorage.setItem('s4hana-theme', isDark ? 'dark' : 'light');
        this.updateThemeToggleIcon(isDark);
        // Re-render chart if on dashboard to match background
        if (this.state.currentView === 'dashboard') {
            this.renderSVGChart();
        }
    },

    updateThemeToggleIcon(isDark) {
        const icon = document.querySelector('#theme-toggle i');
        if (icon) {
            icon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-fill';
        }
    },

    // Client-side Router
    async navigate(view) {
        this.state.currentView = view;
        
        // Update sidebar active state
        document.querySelectorAll('.sap-nav-item').forEach(item => {
            if (item.getAttribute('data-view') === view) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Display Loading Spinner
        const workspace = document.getElementById('sap-workspace');
        workspace.innerHTML = `<div style="display:flex; justify-content:center; align-items:center; height:100%; color:var(--sap-text-muted); font-size:14px;"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading system data...</span></div></div>`;

        try {
            // Load fresh data based on view
            if (view === 'dashboard') {
                await this.loadDashboardData();
                this.renderDashboard();
            } else if (view === 'materials') {
                await this.loadMaterialsData();
                this.renderMaterials();
            } else if (view === 'vendors') {
                await this.loadVendorsData();
                this.renderVendors();
            } else if (view === 'customers') {
                await this.loadCustomersData();
                this.renderCustomers();
            } else if (view === 'purchase_orders') {
                await this.loadPOData();
                await this.loadMaterialsData();
                await this.loadVendorsData();
                this.renderPurchaseOrders();
            } else if (view === 'sales_orders') {
                await this.loadSOData();
                await this.loadMaterialsData();
                await this.loadCustomersData();
                this.renderSalesOrders();
            } else if (view === 'financials') {
                await this.loadFinancialData();
                this.renderFinancials();
            }
        } catch (error) {
            console.error(error);
            workspace.innerHTML = `<div style="padding:20px; color:var(--sap-error);"><p>Error connecting to ERP core. Please ensure Apache/PHP is running.</p><p style="font-size:11px;">Details: ${error.message}</p></div>`;
        }
    },

    // ----------------------------------------------------
    // API FETCH WRAPPERS
    // ----------------------------------------------------
    async loadDashboardData() {
        const res = await fetch('api.php?action=get_dashboard_stats');
        const data = await res.json();
        if (data.success) {
            this.state.stats = data.data;
        } else {
            throw new Error(data.message);
        }
    },

    async loadMaterialsData() {
        const res = await fetch('api.php?action=get_materials');
        const data = await res.json();
        if (data.success) {
            this.state.materials = data.data;
        }
    },

    async loadVendorsData() {
        const res = await fetch('api.php?action=get_vendors');
        const data = await res.json();
        if (data.success) {
            this.state.vendors = data.data;
        }
    },

    async loadCustomersData() {
        const res = await fetch('api.php?action=get_customers');
        const data = await res.json();
        if (data.success) {
            this.state.customers = data.data;
        }
    },

    async loadPOData() {
        const res = await fetch('api.php?action=get_purchase_orders');
        const data = await res.json();
        if (data.success) {
            this.state.pos = data.data;
        }
    },

    async loadSOData() {
        const res = await fetch('api.php?action=get_sales_orders');
        const data = await res.json();
        if (data.success) {
            this.state.sos = data.data;
        }
    },

    async loadFinancialData() {
        const res = await fetch('api.php?action=get_financial_reports');
        const data = await res.json();
        if (data.success) {
            this.state.financials = data.data;
        }
    },

    // ----------------------------------------------------
    // VIEW RENDERING METHODS
    // ----------------------------------------------------
    renderDashboard() {
        const stats = this.state.stats;
        const workspace = document.getElementById('sap-workspace');
        
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>Fiori Launchpad</h1>
                <p>SAP S/4HANA Cloud (Enterprise Edition) • Active Client: 100 • User: ERPADMIN</p>
            </div>

            <!-- KPI Tiles Grid -->
            <div class="fiori-tiles-grid">
                <div class="fiori-tile" data-target="materials">
                    <div class="fiori-tile-header">Materials (MM)</div>
                    <div class="fiori-tile-title">Material Master & Stock</div>
                    <div class="fiori-tile-kpi">${stats.total_materials}</div>
                    <div class="fiori-tile-footer">Total active material SKU</div>
                </div>
                <div class="fiori-tile" data-target="purchase_orders">
                    <div class="fiori-tile-header">Procurement (MM)</div>
                    <div class="fiori-tile-title">Open Purchase Orders</div>
                    <div class="fiori-tile-kpi">${stats.open_pos}</div>
                    <div class="fiori-tile-footer">Pending goods receipt</div>
                </div>
                <div class="fiori-tile" data-target="sales_orders">
                    <div class="fiori-tile-header">Sales (SD)</div>
                    <div class="fiori-tile-title">Sales Orders</div>
                    <div class="fiori-tile-kpi">${stats.total_sales_count}</div>
                    <div class="fiori-tile-footer">Total orders processed</div>
                </div>
                <div class="fiori-tile" data-target="financials">
                    <div class="fiori-tile-header">Financials (FI)</div>
                    <div class="fiori-tile-title">Cash & Bank Account</div>
                    <div class="fiori-tile-kpi">Rp ${this.formatNumber(stats.cash_balance)}</div>
                    <div class="fiori-tile-footer">Liquid capital balance</div>
                </div>
            </div>

            <!-- Multi Column Grid -->
            <div class="financial-statement-grid" style="align-items: stretch;">
                <!-- Financial Chart Card -->
                <div class="fiori-card" style="flex: 1;">
                    <div class="fiori-card-header">
                        <div class="fiori-card-title"><i class="bi bi-graph-up"></i> Financial Performance Summary</div>
                    </div>
                    <div class="fiori-card-content">
                        <div id="dashboard-chart-container" class="fiori-chart-container"></div>
                    </div>
                </div>

                <!-- Recent Journal Entries Card -->
                <div class="fiori-card" style="flex: 1;">
                    <div class="fiori-card-header">
                        <div class="fiori-card-title"><i class="bi bi-journal-text"></i> Recent Accounting Documents (FI)</div>
                    </div>
                    <div class="fiori-card-content" style="padding: 0;">
                        <div class="fiori-table-wrapper" style="border: none; border-radius: 0;">
                            <table class="fiori-table">
                                <thead>
                                    <tr>
                                        <th>Doc #</th>
                                        <th>Date</th>
                                        <th>Description</th>
                                        <th style="text-align: right;">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${stats.recent_journals.map(j => `
                                        <tr>
                                            <td><span style="font-family:monospace; font-weight:600; color:var(--sap-primary);">${j.doc_number}</span></td>
                                            <td>${j.posting_date}</td>
                                            <td>${j.description}</td>
                                            <td style="text-align: right; font-weight: 600;">Rp ${this.formatNumber(j.amount)}</td>
                                        </tr>
                                    `).join('') || '<tr><td colspan="4" style="text-align:center; color:var(--sap-text-muted);">No entries yet</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        this.renderSVGChart();
    },

    renderSVGChart() {
        const stats = this.state.stats;
        const container = document.getElementById('dashboard-chart-container');
        if (!container) return;

        const chartData = [
            { label: 'Bank Cash', val: stats.cash_balance, color: '#0a6ed1' },
            { label: 'Sales Revenue', val: stats.revenue, color: '#15803d' },
            { label: 'Net Income', val: stats.net_profit, color: stats.net_profit >= 0 ? '#b45309' : '#b91c1c' }
        ];

        // Find max value to scale chart columns
        const maxVal = Math.max(...chartData.map(d => Math.abs(d.val)), 1000);
        const height = 160;
        const width = 360;
        
        let colsHtml = '';
        chartData.forEach((item, idx) => {
            const colWidth = 50;
            const gap = 60;
            const x = 50 + idx * (colWidth + gap);
            
            // Calculate height scale
            const percent = Math.abs(item.val) / maxVal;
            const colHeight = Math.max(percent * (height - 40), 5); // minimum height 5px
            const y = height - 30 - colHeight;
            
            colsHtml += `
                <!-- Bar -->
                <rect x="${x}" y="${y}" width="${colWidth}" height="${colHeight}" fill="${item.color}" rx="6" />
                <!-- Value label -->
                <text x="${x + colWidth/2}" y="${y - 8}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--sap-text)">Rp ${this.formatNumber(item.val)}</text>
                <!-- Axis label -->
                <text x="${x + colWidth/2}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="500" fill="var(--sap-text-muted)">${item.label}</text>
            `;
        });

        container.innerHTML = `
            <svg width="100%" height="100%" viewBox="0 0 ${width} ${height}" style="overflow: visible;">
                <!-- Grid helper lines -->
                <line x1="20" y1="${height - 30}" x2="${width - 20}" y2="${height - 30}" stroke="var(--sap-border)" stroke-width="1" />
                <line x1="20" y1="${(height - 30)/2}" x2="${width - 20}" y2="${(height - 30)/2}" stroke="var(--sap-border)" stroke-width="1" stroke-dasharray="3,3" />
                
                ${colsHtml}
            </svg>
        `;
    },

    renderMaterials() {
        const workspace = document.getElementById('sap-workspace');
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>Material Master Data & Inventory</h1>
                <p>Create materials, track physical units, and inspect current stock levels.</p>
            </div>

            <div class="fiori-card">
                <div class="fiori-card-header">
                    <div class="fiori-card-title">Materials Listing</div>
                    <button class="fiori-btn" id="btn-add-material"><i class="bi bi-plus-lg"></i> Add New Material</button>
                </div>
                <div class="fiori-card-content">
                    <div class="fiori-toolbar">
                        <div class="fiori-search-container">
                            <input type="text" class="fiori-input search-box" placeholder="Search by Material ID or Name..." data-table="materials-table">
                        </div>
                    </div>
                    <div class="fiori-table-wrapper">
                        <table class="fiori-table" id="materials-table">
                            <thead>
                                <tr>
                                    <th>Material ID</th>
                                    <th>Name</th>
                                    <th>Description</th>
                                    <th>Unit</th>
                                    <th style="text-align: right;">Standard Cost (Rp)</th>
                                    <th style="text-align: right;">Stock Balance</th>
                                    <th style="text-align: right;">Stock Value</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.state.materials.map(m => `
                                    <tr>
                                        <td><span style="font-family:monospace; font-weight:600; color:var(--sap-primary);">${m.code}</span></td>
                                        <td style="font-weight: 500;">${m.name}</td>
                                        <td>${m.description}</td>
                                        <td>${m.unit}</td>
                                        <td style="text-align: right;">Rp ${this.formatNumber(m.standard_cost)}</td>
                                        <td style="text-align: right; font-weight: 600; color: ${m.stock_qty <= 10 ? 'var(--sap-error)' : 'inherit'}">${m.stock_qty}</td>
                                        <td style="text-align: right; font-weight: 600;">Rp ${this.formatNumber(m.stock_qty * m.standard_cost)}</td>
                                    </tr>
                                `).join('') || '<tr><td colspan="7" style="text-align:center; color:var(--sap-text-muted);">No materials found.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        this.bindSearchEvent();
        
        document.getElementById('btn-add-material').addEventListener('click', () => {
            this.showMaterialModal();
        });
    },

    renderVendors() {
        const workspace = document.getElementById('sap-workspace');
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>Supplier Directory</h1>
                <p>Manage vendors, emails, and primary contact addresses for Materials Management.</p>
            </div>

            <div class="fiori-card">
                <div class="fiori-card-header">
                    <div class="fiori-card-title">Vendors Master</div>
                    <button class="fiori-btn" id="btn-add-vendor"><i class="bi bi-plus-lg"></i> Register Vendor</button>
                </div>
                <div class="fiori-card-content">
                    <div class="fiori-toolbar">
                        <div class="fiori-search-container">
                            <input type="text" class="fiori-input search-box" placeholder="Search by Supplier ID or Name..." data-table="vendors-table">
                        </div>
                    </div>
                    <div class="fiori-table-wrapper">
                        <table class="fiori-table" id="vendors-table">
                            <thead>
                                <tr>
                                    <th>Supplier Code</th>
                                    <th>Supplier Name</th>
                                    <th>Email</th>
                                    <th>Address</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.state.vendors.map(v => `
                                    <tr>
                                        <td><span style="font-family:monospace; font-weight:600; color:var(--sap-primary);">${v.code}</span></td>
                                        <td style="font-weight: 500;">${v.name}</td>
                                        <td>${v.email}</td>
                                        <td>${v.address}</td>
                                    </tr>
                                `).join('') || '<tr><td colspan="4" style="text-align:center; color:var(--sap-text-muted);">No vendors registered.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        this.bindSearchEvent();

        document.getElementById('btn-add-vendor').addEventListener('click', () => {
            this.showVendorModal();
        });
    },

    renderCustomers() {
        const workspace = document.getElementById('sap-workspace');
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>Customer Directory</h1>
                <p>Manage customers, billing/delivery channels, and addresses for Sales & Distribution.</p>
            </div>

            <div class="fiori-card">
                <div class="fiori-card-header">
                    <div class="fiori-card-title">Customers Master</div>
                    <button class="fiori-btn" id="btn-add-customer"><i class="bi bi-plus-lg"></i> Register Customer</button>
                </div>
                <div class="fiori-card-content">
                    <div class="fiori-toolbar">
                        <div class="fiori-search-container">
                            <input type="text" class="fiori-input search-box" placeholder="Search by Customer ID or Name..." data-table="customers-table">
                        </div>
                    </div>
                    <div class="fiori-table-wrapper">
                        <table class="fiori-table" id="customers-table">
                            <thead>
                                <tr>
                                    <th>Customer Code</th>
                                    <th>Customer Name</th>
                                    <th>Email</th>
                                    <th>Address</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.state.customers.map(c => `
                                    <tr>
                                        <td><span style="font-family:monospace; font-weight:600; color:var(--sap-primary);">${c.code}</span></td>
                                        <td style="font-weight: 500;">${c.name}</td>
                                        <td>${c.email}</td>
                                        <td>${c.address}</td>
                                    </tr>
                                `).join('') || '<tr><td colspan="4" style="text-align:center; color:var(--sap-text-muted);">No customers registered.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        this.bindSearchEvent();

        document.getElementById('btn-add-customer').addEventListener('click', () => {
            this.showCustomerModal();
        });
    },

    renderPurchaseOrders() {
        const workspace = document.getElementById('sap-workspace');
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>Purchase Orders & Goods Receipt (MM)</h1>
                <p>Create procurement contracts (ME21N), receive items (MIGO), and post payments to suppliers.</p>
            </div>

            <div class="fiori-card">
                <div class="fiori-card-header">
                    <div class="fiori-card-title">Procurement Log</div>
                    <button class="fiori-btn" id="btn-create-po"><i class="bi bi-plus-lg"></i> Create Purchase Order (ME21N)</button>
                </div>
                <div class="fiori-card-content">
                    <div class="fiori-toolbar">
                        <div class="fiori-search-container">
                            <input type="text" class="fiori-input search-box" placeholder="Search Purchase Orders..." data-table="po-table">
                        </div>
                    </div>
                    
                    ${this.state.pos.map(po => {
                        let statusClass = 'status-open';
                        if (po.status === 'Received') statusClass = 'status-received';
                        if (po.status === 'Invoiced') statusClass = 'status-invoiced';

                        return `
                            <div class="po-card" style="border:1px solid var(--sap-border); border-radius:8px; padding:16px; margin-bottom:16px; background-color:var(--sap-card-bg);">
                                <div style="display:flex; justify-content:between; align-items:center; border-bottom:1px solid var(--sap-border); padding-bottom:8px; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                                    <div>
                                        <span style="font-family:monospace; font-weight:700; font-size:14px; color:var(--sap-primary);">${po.po_number}</span>
                                        <span style="margin-left:12px; font-size:12px; color:var(--sap-text-muted);">${po.po_date}</span>
                                    </div>
                                    <div style="margin-left:auto; display:flex; align-items:center; gap:8px;">
                                        <span class="status-badge ${statusClass}">${po.status}</span>
                                        ${po.status === 'Open' ? `
                                            <button class="fiori-btn fiori-btn-success post-gr-btn" data-id="${po.id}" style="padding:4px 8px; font-size:11px;"><i class="bi bi-box-seam"></i> Post GR (MIGO)</button>
                                        ` : ''}
                                        ${po.status === 'Received' ? `
                                            <button class="fiori-btn pay-vendor-btn" data-id="${po.id}" style="padding:4px 8px; font-size:11px; background-color:#6366f1;"><i class="bi bi-wallet2"></i> Pay Supplier</button>
                                        ` : ''}
                                    </div>
                                </div>
                                <div style="font-size:13px; margin-bottom:10px;">
                                    <strong>Vendor:</strong> ${po.vendor_name}
                                </div>
                                <div class="fiori-table-wrapper" style="border-radius:4px; max-height:200px; overflow-y:auto;">
                                    <table class="fiori-table" style="font-size:12px;">
                                        <thead>
                                            <tr>
                                                <th>Material</th>
                                                <th>Qty</th>
                                                <th style="text-align: right;">Unit Price (Rp)</th>
                                                <th style="text-align: right;">Item Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${po.items.map(item => `
                                                <tr>
                                                    <td><span style="font-family:monospace; font-weight:600; color:var(--sap-primary);">${item.material_code}</span> - ${item.material_name}</td>
                                                    <td>${item.qty}</td>
                                                    <td style="text-align: right;">Rp ${this.formatNumber(item.unit_price)}</td>
                                                    <td style="text-align: right; font-weight:600;">Rp ${this.formatNumber(item.qty * item.unit_price)}</td>
                                                </tr>
                                            `).join('')}
                                            <tr style="background-color:var(--sap-active); font-weight:700;">
                                                <td colspan="3" style="text-align:right; border-top:1px solid var(--sap-border);">Total PO Value:</td>
                                                <td style="text-align:right; border-top:1px solid var(--sap-border);">Rp ${this.formatNumber(po.total_amount)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        `;
                    }).join('') || '<div style="text-align:center; color:var(--sap-text-muted); padding:30px;">No purchase orders generated.</div>'}
                </div>
            </div>
        `;

        this.bindPOActionEvents();
    },

    bindPOActionEvents() {
        document.getElementById('btn-create-po').addEventListener('click', () => {
            this.showPOModal();
        });

        // Goods Receipt (MIGO)
        document.querySelectorAll('.post-gr-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const poId = btn.getAttribute('data-id');
                if (confirm("Verify and post Goods Receipt (MIGO) for this PO? Stock levels will be updated instantly and Ledger entries will record.")) {
                    try {
                        const res = await fetch('api.php?action=goods_receipt', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ po_id: poId })
                        });
                        const data = await res.json();
                        if (data.success) {
                            this.showToast(data.message, 'success');
                            this.navigate('purchase_orders');
                        } else {
                            this.showToast(data.message, 'error');
                        }
                    } catch (err) {
                        this.showToast("Network posting failure", 'error');
                    }
                }
            });
        });

        // Supplier Payment (PV)
        document.querySelectorAll('.pay-vendor-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const poId = btn.getAttribute('data-id');
                if (confirm("Proceed to post payment to supplier? A cash outflow entry will be recorded in the general ledger.")) {
                    try {
                        const res = await fetch('api.php?action=pay_vendor', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ po_id: poId })
                        });
                        const data = await res.json();
                        if (data.success) {
                            this.showToast(data.message, 'success');
                            this.navigate('purchase_orders');
                        } else {
                            this.showToast(data.message, 'error');
                        }
                    } catch (err) {
                        this.showToast("Network posting failure", 'error');
                    }
                }
            });
        });
    },

    renderSalesOrders() {
        const workspace = document.getElementById('sap-workspace');
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>Sales & Distribution (SD)</h1>
                <p>Register sales orders (VA01), verify material inventory, generate sales billing, and record collections.</p>
            </div>

            <div class="fiori-card">
                <div class="fiori-card-header">
                    <div class="fiori-card-title">Sales Order Log</div>
                    <button class="fiori-btn" id="btn-create-so" style="background-color:#0891b2;"><i class="bi bi-plus-lg"></i> Create Sales Order (VA01)</button>
                </div>
                <div class="fiori-card-content">
                    <div class="fiori-toolbar">
                        <div class="fiori-search-container">
                            <input type="text" class="fiori-input search-box" placeholder="Search Sales Orders..." data-table="so-table">
                        </div>
                    </div>
                    
                    ${this.state.sos.map(so => {
                        let statusClass = 'status-open';
                        if (so.status === 'Delivered') statusClass = 'status-delivered';
                        if (so.status === 'Invoiced') statusClass = 'status-invoiced';

                        return `
                            <div class="so-card" style="border:1px solid var(--sap-border); border-radius:8px; padding:16px; margin-bottom:16px; background-color:var(--sap-card-bg);">
                                <div style="display:flex; justify-content:between; align-items:center; border-bottom:1px solid var(--sap-border); padding-bottom:8px; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                                    <div>
                                        <span style="font-family:monospace; font-weight:700; font-size:14px; color:#0891b2;">${so.so_number}</span>
                                        <span style="margin-left:12px; font-size:12px; color:var(--sap-text-muted);">${so.so_date}</span>
                                    </div>
                                    <div style="margin-left:auto; display:flex; align-items:center; gap:8px;">
                                        <span class="status-badge ${statusClass}">${so.status}</span>
                                        ${so.status === 'Delivered' ? `
                                            <button class="fiori-btn receive-payment-btn" data-id="${so.id}" style="padding:4px 8px; font-size:11px; background-color:var(--sap-success);"><i class="bi bi-cash-coin"></i> Receive Payment</button>
                                        ` : ''}
                                    </div>
                                </div>
                                <div style="font-size:13px; margin-bottom:10px;">
                                    <strong>Customer:</strong> ${so.customer_name}
                                </div>
                                <div class="fiori-table-wrapper" style="border-radius:4px; max-height:200px; overflow-y:auto;">
                                    <table class="fiori-table" style="font-size:12px;">
                                        <thead>
                                            <tr>
                                                <th>Material</th>
                                                <th>Qty</th>
                                                <th style="text-align: right;">Unit Price (Rp)</th>
                                                <th style="text-align: right;">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${so.items.map(item => `
                                                <tr>
                                                    <td><span style="font-family:monospace; font-weight:600; color:var(--sap-primary);">${item.material_code}</span> - ${item.material_name}</td>
                                                    <td>${item.qty}</td>
                                                    <td style="text-align: right;">Rp ${this.formatNumber(item.unit_price)}</td>
                                                    <td style="text-align: right; font-weight:600;">Rp ${this.formatNumber(item.qty * item.unit_price)}</td>
                                                </tr>
                                            `).join('')}
                                            <tr style="background-color:var(--sap-active); font-weight:700;">
                                                <td colspan="3" style="text-align:right; border-top:1px solid var(--sap-border);">Invoice Amount:</td>
                                                <td style="text-align:right; border-top:1px solid var(--sap-border);">Rp ${this.formatNumber(so.total_amount)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        `;
                    }).join('') || '<div style="text-align:center; color:var(--sap-text-muted); padding:30px;">No sales orders generated.</div>'}
                </div>
            </div>
        `;

        this.bindSOActionEvents();
    },

    bindSOActionEvents() {
        document.getElementById('btn-create-so').addEventListener('click', () => {
            this.showSOModal();
        });

        // Receive Payment from customer (RC)
        document.querySelectorAll('.receive-payment-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const soId = btn.getAttribute('data-id');
                if (confirm("Register billing payment collection? Bank accounts will be credited and Accounts Receivable settled.")) {
                    try {
                        const res = await fetch('api.php?action=receive_payment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ so_id: soId })
                        });
                        const data = await res.json();
                        if (data.success) {
                            this.showToast(data.message, 'success');
                            this.navigate('sales_orders');
                        } else {
                            this.showToast(data.message, 'error');
                        }
                    } catch (err) {
                        this.showToast("Network posting failure", 'error');
                    }
                }
            });
        });
    },

    renderFinancials() {
        const financials = this.state.financials;
        const workspace = document.getElementById('sap-workspace');
        
        workspace.innerHTML = `
            <div class="fiori-page-header">
                <h1>General Ledger & Financial Accounting (FI)</h1>
                <p>Audits double-entry books, manual journal vouchers (JV), and dynamic Balance Sheet and P&L statements.</p>
            </div>

            <div class="fiori-card">
                <div class="fiori-card-header">
                    <div class="financial-tabs-header" style="border:none; margin:0; padding:0;">
                        <button class="financial-tab-btn active" data-pane="tab-balance-sheet">Balance Sheet</button>
                        <button class="financial-tab-btn" data-pane="tab-profit-loss">Profit & Loss (P&L)</button>
                        <button class="financial-tab-btn" data-pane="tab-audit-log">General Ledger Journal Log</button>
                        <button class="financial-tab-btn" data-pane="tab-chart-accounts">Chart of Accounts</button>
                    </div>
                    <button class="fiori-btn" id="btn-manual-journal" style="background-color:#4f46e5;"><i class="bi bi-file-earmark-text"></i> Post Manual Journal Entry</button>
                </div>
                <div class="fiori-card-content">
                    
                    <!-- TAB 1: BALANCE SHEET -->
                    <div class="financial-tab-pane active" id="tab-balance-sheet">
                        <div class="financial-statement-grid">
                            <!-- Assets -->
                            <div class="financial-statement-section">
                                <div class="financial-statement-section-header" style="color:var(--sap-primary); background-color:var(--sap-active);">Assets</div>
                                ${financials.balance_sheet.assets.map(acc => `
                                    <div class="financial-statement-row">
                                        <span><span style="color:var(--sap-text-muted); font-family:monospace; margin-right:8px;">${acc.code}</span> ${acc.name}</span>
                                        <span style="font-weight:600;">Rp ${this.formatNumber(acc.balance)}</span>
                                    </div>
                                `).join('')}
                                <div class="financial-statement-total">
                                    <span>Total Assets</span>
                                    <span>Rp ${this.formatNumber(financials.balance_sheet.total_assets)}</span>
                                </div>
                            </div>

                            <!-- Liabilities & Equities -->
                            <div style="display:flex; flex-direction:column; gap:20px;">
                                <div class="financial-statement-section">
                                    <div class="financial-statement-section-header" style="color:var(--sap-warning); background-color:var(--sap-warning-bg);">Liabilities</div>
                                    ${financials.balance_sheet.liabilities.map(acc => `
                                        <div class="financial-statement-row">
                                            <span><span style="color:var(--sap-text-muted); font-family:monospace; margin-right:8px;">${acc.code}</span> ${acc.name}</span>
                                            <span style="font-weight:600;">Rp ${this.formatNumber(acc.balance)}</span>
                                        </div>
                                    `).join('') || '<div class="financial-statement-row" style="color:var(--sap-text-muted);">No Liabilities</div>'}
                                    <div class="financial-statement-total">
                                        <span>Total Liabilities</span>
                                        <span>Rp ${this.formatNumber(financials.balance_sheet.total_liabilities)}</span>
                                    </div>
                                </div>

                                <div class="financial-statement-section">
                                    <div class="financial-statement-section-header" style="color:var(--sap-success); background-color:var(--sap-success-bg);">Equity</div>
                                    ${financials.balance_sheet.equity.map(acc => `
                                        <div class="financial-statement-row">
                                            <span><span style="color:var(--sap-text-muted); font-family:monospace; margin-right:8px;">${acc.code}</span> ${acc.name}</span>
                                            <span style="font-weight:600; color: ${acc.balance < 0 ? 'var(--sap-error)' : 'inherit'}">Rp ${this.formatNumber(acc.balance)}</span>
                                        </div>
                                    `).join('')}
                                    <div class="financial-statement-total">
                                        <span>Total Equity</span>
                                        <span>Rp ${this.formatNumber(financials.balance_sheet.total_equity)}</span>
                                    </div>
                                </div>
                                
                                <div class="financial-statement-total" style="background-color: var(--sap-active); border-top:2px solid var(--sap-primary); font-size:14px; font-weight:700;">
                                    <span>Total Liabilities & Equity</span>
                                    <span>Rp ${this.formatNumber(financials.balance_sheet.total_liabilities + financials.balance_sheet.total_equity)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- TAB 2: P&L -->
                    <div class="financial-tab-pane" id="tab-profit-loss">
                        <div class="financial-statement-grid" style="grid-template-columns: 1fr;">
                            <div class="financial-statement-section" style="max-width: 600px; margin: 0 auto; width: 100%;">
                                <div class="financial-statement-section-header" style="color:var(--sap-primary); background-color:var(--sap-active);">Profit & Loss Statement</div>
                                
                                <div class="financial-statement-row" style="font-weight:600; background-color:rgba(0,0,0,0.01);">
                                    <span>Revenues</span>
                                    <span></span>
                                </div>
                                ${financials.p_and_l.revenues.map(acc => `
                                    <div class="financial-statement-row" style="padding-left:32px;">
                                        <span>${acc.name}</span>
                                        <span>Rp ${this.formatNumber(acc.balance)}</span>
                                    </div>
                                `).join('') || '<div class="financial-statement-row" style="padding-left:32px; color:var(--sap-text-muted);">No sales record</div>'}
                                
                                <div class="financial-statement-row" style="font-weight:600; border-top:1px solid var(--sap-border);">
                                    <span>Total Revenues (Gross)</span>
                                    <span style="color:var(--sap-success);">Rp ${this.formatNumber(financials.p_and_l.total_revenue)}</span>
                                </div>

                                <div class="financial-statement-row" style="font-weight:600; background-color:rgba(0,0,0,0.01); margin-top:10px;">
                                    <span>Cost & Operating Expenses</span>
                                    <span></span>
                                </div>
                                ${financials.p_and_l.expenses.map(acc => `
                                    <div class="financial-statement-row" style="padding-left:32px;">
                                        <span>${acc.name}</span>
                                        <span>Rp ${this.formatNumber(acc.balance)}</span>
                                    </div>
                                `).join('') || '<div class="financial-statement-row" style="padding-left:32px; color:var(--sap-text-muted);">No expenses recorded</div>'}
                                
                                <div class="financial-statement-row" style="font-weight:600; border-top:1px solid var(--sap-border);">
                                    <span>Total Operating Costs</span>
                                    <span style="color:var(--sap-error);">Rp ${this.formatNumber(financials.p_and_l.total_expense)}</span>
                                </div>

                                <div class="financial-statement-total" style="margin-top:20px; font-size:16px;">
                                    <span>Net Operational Profit / Loss</span>
                                    <span style="color: ${financials.p_and_l.net_income >= 0 ? 'var(--sap-success)' : 'var(--sap-error)'};">Rp ${this.formatNumber(financials.p_and_l.net_income)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- TAB 3: AUDIT JOURNAL LOG -->
                    <div class="financial-tab-pane" id="tab-audit-log">
                        <div class="fiori-toolbar">
                            <div class="fiori-search-container">
                                <input type="text" class="fiori-input search-box" placeholder="Filter Journal Logs..." data-table="journals-table">
                            </div>
                        </div>
                        <div class="fiori-table-wrapper" style="max-height: 400px;">
                            <table class="fiori-table" id="journals-table">
                                <thead>
                                    <tr>
                                        <th>Doc Code</th>
                                        <th>Type</th>
                                        <th>Posting Date</th>
                                        <th>Description</th>
                                        <th>Debit Acc</th>
                                        <th>Credit Acc</th>
                                        <th style="text-align: right;">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${financials.journals.map(j => `
                                        <tr>
                                            <td><span style="font-family:monospace; font-weight:700; color:var(--sap-primary);">${j.doc_number}</span></td>
                                            <td><span class="status-badge" style="font-size:10px; padding:2px 6px; background-color: var(--sap-active);">${j.doc_type}</span></td>
                                            <td>${j.posting_date}</td>
                                            <td>${j.description}</td>
                                            <td><span style="font-family:monospace; font-weight:600;">${j.debit_acc}</span></td>
                                            <td><span style="font-family:monospace; font-weight:600;">${j.credit_acc}</span></td>
                                            <td style="text-align: right; font-weight: 600;">Rp ${this.formatNumber(j.amount)}</td>
                                        </tr>
                                    `).join('') || '<tr><td colspan="7" style="text-align:center; color:var(--sap-text-muted);">No ledger logs.</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- TAB 4: CHART OF ACCOUNTS -->
                    <div class="financial-tab-pane" id="tab-chart-accounts">
                        <div class="fiori-table-wrapper">
                            <table class="fiori-table">
                                <thead>
                                    <tr>
                                        <th>Account Code</th>
                                        <th>Account Description</th>
                                        <th>Category Type</th>
                                        <th style="text-align: right;">Total Debits</th>
                                        <th style="text-align: right;">Total Credits</th>
                                        <th style="text-align: right;">Net Current Balance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${financials.gl_accounts.map(acc => `
                                        <tr>
                                            <td><span style="font-family:monospace; font-weight:700;">${acc.code}</span></td>
                                            <td style="font-weight: 500;">${acc.name}</td>
                                            <td>${acc.type}</td>
                                            <td style="text-align: right; color:var(--sap-text-muted);">Rp ${this.formatNumber(acc.total_debit)}</td>
                                            <td style="text-align: right; color:var(--sap-text-muted);">Rp ${this.formatNumber(acc.total_credit)}</td>
                                            <td style="text-align: right; font-weight: 600; color: ${acc.balance < 0 ? 'var(--sap-error)' : 'inherit'}">Rp ${this.formatNumber(acc.balance)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>
        `;

        this.bindFinancialTabs();
        this.bindSearchEvent();
        
        document.getElementById('btn-manual-journal').addEventListener('click', () => {
            this.showManualJournalModal();
        });
    },

    bindFinancialTabs() {
        document.querySelectorAll('.financial-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove actives
                document.querySelectorAll('.financial-tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.financial-tab-pane').forEach(p => p.classList.remove('active'));
                
                // Add actives
                btn.classList.add('active');
                const paneId = btn.getAttribute('data-pane');
                document.getElementById(paneId).classList.add('active');
            });
        });
    },

    // ----------------------------------------------------
    // SEARCH FILTER LOGIC
    // ----------------------------------------------------
    bindSearchEvent() {
        const searchBox = document.querySelector('.search-box');
        if (!searchBox) return;

        searchBox.addEventListener('keyup', () => {
            const query = searchBox.value.toLowerCase();
            const tableId = searchBox.getAttribute('data-table');
            const rows = document.querySelectorAll(`#${tableId} tbody tr`);
            
            rows.forEach(row => {
                const text = row.innerText.toLowerCase();
                if (text.includes(query)) {
                    row.style.display = '';
                } else {
                    row.style.display = 'none';
                }
            });
        });
    },

    // ----------------------------------------------------
    // MODAL DIALOG POPUPS
    // ----------------------------------------------------
    showModal(title, bodyHtml, footerHtml) {
        let overlay = document.getElementById('sap-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'sap-modal-overlay';
            overlay.className = 'fiori-modal-overlay';
            document.body.appendChild(overlay);
        }

        overlay.innerHTML = `
            <div class="fiori-modal">
                <div class="fiori-modal-header">
                    <span class="fiori-modal-title">${title}</span>
                    <button class="fiori-modal-close" onclick="App.closeModal()">&times;</button>
                </div>
                <div class="fiori-modal-body">${bodyHtml}</div>
                <div class="fiori-modal-footer">${footerHtml}</div>
            </div>
        `;

        setTimeout(() => overlay.classList.add('active'), 50);
    },

    closeModal() {
        const overlay = document.getElementById('sap-modal-overlay');
        if (overlay) {
            overlay.classList.remove('active');
        }
    },

    // CREATE MATERIAL MODAL
    showMaterialModal() {
        const body = `
            <form id="form-add-material">
                <div class="fiori-form-group">
                    <label class="fiori-label">Material Master ID (Code)</label>
                    <input type="text" name="code" class="fiori-input" placeholder="e.g. MAT-500" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Material Name</label>
                    <input type="text" name="name" class="fiori-input" placeholder="e.g. Copper Plate" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Description</label>
                    <input type="text" name="description" class="fiori-input" placeholder="Detailed specs...">
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
                    <div class="fiori-form-group">
                        <label class="fiori-label">Unit of Measure (UoM)</label>
                        <select name="unit" class="fiori-select" required>
                            <option value="PC">PC (Pieces)</option>
                            <option value="KG">KG (Kilograms)</option>
                            <option value="M">M (Meters)</option>
                            <option value="L">L (Liters)</option>
                        </select>
                    </div>
                    <div class="fiori-form-group">
                        <label class="fiori-label">Standard Cost (Rp)</label>
                        <input type="number" step="1" name="standard_cost" class="fiori-input" placeholder="0" required>
                    </div>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Initial Upload Stock (Optional)</label>
                    <input type="number" step="0.01" name="stock_qty" class="fiori-input" value="0">
                </div>
            </form>
        `;
        const footer = `
            <button class="fiori-btn fiori-btn-secondary" onclick="App.closeModal()">Cancel</button>
            <button class="fiori-btn" id="btn-save-material">Create Record</button>
        `;

        this.showModal("Create Material Master (MM)", body, footer);

        document.getElementById('btn-save-material').addEventListener('click', async () => {
            const form = document.getElementById('form-add-material');
            if (!form.reportValidity()) return;

            const formData = new FormData(form);
            const payload = Object.fromEntries(formData.entries());

            try {
                const res = await fetch('api.php?action=add_material', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (data.success) {
                    this.showToast(data.message, 'success');
                    this.closeModal();
                    this.navigate('materials');
                } else {
                    this.showToast(data.message, 'error');
                }
            } catch (err) {
                this.showToast("Connection failed", 'error');
            }
        });
    },

    // CREATE VENDOR MODAL
    showVendorModal() {
        const body = `
            <form id="form-add-vendor">
                <div class="fiori-form-group">
                    <label class="fiori-label">Vendor ID (Code)</label>
                    <input type="text" name="code" class="fiori-input" placeholder="e.g. VEN-004" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Vendor Name</label>
                    <input type="text" name="name" class="fiori-input" placeholder="e.g. TechParts Distribution" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Email Address</label>
                    <input type="email" name="email" class="fiori-input" placeholder="sales@vendor.com">
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Operational Address</label>
                    <input type="text" name="address" class="fiori-input" placeholder="City, State, Zip...">
                </div>
            </form>
        `;
        const footer = `
            <button class="fiori-btn fiori-btn-secondary" onclick="App.closeModal()">Cancel</button>
            <button class="fiori-btn" id="btn-save-vendor">Register Vendor</button>
        `;

        this.showModal("Register Supplier Master (MM)", body, footer);

        document.getElementById('btn-save-vendor').addEventListener('click', async () => {
            const form = document.getElementById('form-add-vendor');
            if (!form.reportValidity()) return;

            const formData = new FormData(form);
            const payload = Object.fromEntries(formData.entries());

            try {
                const res = await fetch('api.php?action=add_vendor', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (data.success) {
                    this.showToast(data.message, 'success');
                    this.closeModal();
                    this.navigate('vendors');
                } else {
                    this.showToast(data.message, 'error');
                }
            } catch (err) {
                this.showToast("Connection failed", 'error');
            }
        });
    },

    // CREATE CUSTOMER MODAL
    showCustomerModal() {
        const body = `
            <form id="form-add-customer">
                <div class="fiori-form-group">
                    <label class="fiori-label">Customer ID (Code)</label>
                    <input type="text" name="code" class="fiori-input" placeholder="e.g. CUS-004" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Customer Name</label>
                    <input type="text" name="name" class="fiori-input" placeholder="e.g. AutoAssemble Corp" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Email Address</label>
                    <input type="email" name="email" class="fiori-input" placeholder="billing@client.com">
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Delivery Address</label>
                    <input type="text" name="address" class="fiori-input" placeholder="Street, State...">
                </div>
            </form>
        `;
        const footer = `
            <button class="fiori-btn fiori-btn-secondary" onclick="App.closeModal()">Cancel</button>
            <button class="fiori-btn" id="btn-save-customer" style="background-color:#0891b2;">Register Customer</button>
        `;

        this.showModal("Register Customer Master (SD)", body, footer);

        document.getElementById('btn-save-customer').addEventListener('click', async () => {
            const form = document.getElementById('form-add-customer');
            if (!form.reportValidity()) return;

            const formData = new FormData(form);
            const payload = Object.fromEntries(formData.entries());

            try {
                const res = await fetch('api.php?action=add_customer', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (data.success) {
                    this.showToast(data.message, 'success');
                    this.closeModal();
                    this.navigate('customers');
                } else {
                    this.showToast(data.message, 'error');
                }
            } catch (err) {
                this.showToast("Connection failed", 'error');
            }
        });
    },

    // CREATE PURCHASE ORDER MODAL (ME21N)
    showPOModal() {
        let matOptions = this.state.materials.map(m => `<option value="${m.id}" data-cost="${m.standard_cost}">${m.code} - ${m.name}</option>`).join('');
        let venOptions = this.state.vendors.map(v => `<option value="${v.id}">${v.code} - ${v.name}</option>`).join('');

        const body = `
            <div class="fiori-form-group">
                <label class="fiori-label">Select Vendor (Supplier)</label>
                <select id="po-vendor-select" class="fiori-select" required>
                    <option value="">-- Choose Vendor --</option>
                    ${venOptions}
                </select>
            </div>
            
            <div style="font-weight:600; font-size:12px; margin-bottom:8px;">PO Line Items:</div>
            <table class="items-builder-table" id="po-items-table">
                <thead>
                    <tr>
                        <th>Material</th>
                        <th style="width:80px;">Qty</th>
                        <th style="width:120px;">Unit Cost (Rp)</th>
                        <th style="width:100px; text-align:right;">Subtotal</th>
                        <th style="width:40px;"></th>
                    </tr>
                </thead>
                <tbody>
                    <!-- JS Appended Rows -->
                </tbody>
            </table>
            
            <button class="fiori-btn fiori-btn-secondary" id="btn-po-add-row" style="font-size:12px; padding:6px 12px;"><i class="bi bi-plus-lg"></i> Add Item Line</button>
        `;

        const footer = `
            <button class="fiori-btn fiori-btn-secondary" onclick="App.closeModal()">Close</button>
            <button class="fiori-btn" id="btn-submit-po">Post Purchase Order</button>
        `;

        this.showModal("Create Purchase Order (ME21N)", body, footer);

        // Add initial row
        this.addPOItemRow(matOptions);

        document.getElementById('btn-po-add-row').addEventListener('click', () => {
            this.addPOItemRow(matOptions);
        });

        document.getElementById('btn-submit-po').addEventListener('click', async () => {
            const vendorId = document.getElementById('po-vendor-select').value;
            if (!vendorId) {
                this.showToast("Please choose a Vendor.", 'error');
                return;
            }

            const rows = document.querySelectorAll('#po-items-table tbody tr');
            if (rows.length === 0) {
                this.showToast("At least one line item is required.", 'error');
                return;
            }

            const items = [];
            let valid = true;
            rows.forEach(row => {
                const material_id = row.querySelector('.po-mat-select').value;
                const qty = parseFloat(row.querySelector('.po-qty-input').value);
                const unit_price = parseFloat(row.querySelector('.po-price-input').value);

                if (!material_id || isNaN(qty) || qty <= 0 || isNaN(unit_price) || unit_price < 0) {
                    valid = false;
                } else {
                    items.push({ material_id, qty, unit_price });
                }
            });

            if (!valid) {
                this.showToast("Please complete all line item values correctly.", 'error');
                return;
            }

            try {
                const res = await fetch('api.php?action=create_purchase_order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ vendor_id: vendorId, items: items })
                });
                const data = await res.json();
                if (data.success) {
                    this.showToast(data.message, 'success');
                    this.closeModal();
                    this.navigate('purchase_orders');
                } else {
                    this.showToast(data.message, 'error');
                }
            } catch (err) {
                this.showToast("Procurement contract generation failed", 'error');
            }
        });
    },

    addPOItemRow(matOptions) {
        const tbody = document.querySelector('#po-items-table tbody');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <select class="fiori-select po-mat-select" style="padding:6px; font-size:12px;">
                    <option value="">-- Select --</option>
                    ${matOptions}
                </select>
            </td>
            <td><input type="number" class="fiori-input po-qty-input" value="1" min="0.1" step="any" style="padding:6px; font-size:12px;"></td>
            <td><input type="number" class="fiori-input po-price-input" value="0" min="0" step="1" style="padding:6px; font-size:12px;"></td>
            <td style="text-align:right; font-weight:600; font-size:12px;" class="row-subtotal">Rp 0</td>
            <td><button class="fiori-modal-close remove-row-btn" style="color:var(--sap-error); font-size:16px;">&times;</button></td>
        `;

        tbody.appendChild(tr);

        // Bind update triggers for subtotal
        const matSelect = tr.querySelector('.po-mat-select');
        const qtyInput = tr.querySelector('.po-qty-input');
        const priceInput = tr.querySelector('.po-price-input');
        const subtotalTd = tr.querySelector('.row-subtotal');
        const removeBtn = tr.querySelector('.remove-row-btn');

        const updateRowSubtotal = () => {
            const qty = parseFloat(qtyInput.value) || 0;
            const price = parseFloat(priceInput.value) || 0;
            subtotalTd.innerText = 'Rp ' + this.formatNumber(qty * price);
        };

        matSelect.addEventListener('change', () => {
            const selectedOpt = matSelect.options[matSelect.selectedIndex];
            if (selectedOpt && selectedOpt.value) {
                const stdCost = parseFloat(selectedOpt.getAttribute('data-cost')) || 0;
                priceInput.value = Math.round(stdCost);
                updateRowSubtotal();
            }
        });

        qtyInput.addEventListener('input', updateRowSubtotal);
        priceInput.addEventListener('input', updateRowSubtotal);
        removeBtn.addEventListener('click', () => tr.remove());
    },

    // CREATE SALES ORDER MODAL (VA01)
    showSOModal() {
        let matOptions = this.state.materials.map(m => `<option value="${m.id}" data-stock="${m.stock_qty}" data-cost="${m.standard_cost}">${m.code} - ${m.name}</option>`).join('');
        let cusOptions = this.state.customers.map(c => `<option value="${c.id}">${c.code} - ${c.name}</option>`).join('');

        const body = `
            <div class="fiori-form-group">
                <label class="fiori-label">Select Customer</label>
                <select id="so-customer-select" class="fiori-select" required>
                    <option value="">-- Choose Customer --</option>
                    ${cusOptions}
                </select>
            </div>
            
            <div style="font-weight:600; font-size:12px; margin-bottom:8px;">Sales Order Line Items:</div>
            <table class="items-builder-table" id="so-items-table">
                <thead>
                    <tr>
                        <th>Material</th>
                        <th style="width:120px;">Stock Check</th>
                        <th style="width:70px;">Qty</th>
                        <th style="width:110px;">Unit Price (Rp)</th>
                        <th style="width:90px; text-align:right;">Subtotal</th>
                        <th style="width:40px;"></th>
                    </tr>
                </thead>
                <tbody>
                    <!-- Appended Rows -->
                </tbody>
            </table>
            
            <button class="fiori-btn fiori-btn-secondary" id="btn-so-add-row" style="font-size:12px; padding:6px 12px;"><i class="bi bi-plus-lg"></i> Add Item Line</button>
        `;

        const footer = `
            <button class="fiori-btn fiori-btn-secondary" onclick="App.closeModal()">Close</button>
            <button class="fiori-btn" id="btn-submit-so" style="background-color:#0891b2;">Post Sales Order (VA01)</button>
        `;

        this.showModal("Create Sales Order (VA01)", body, footer);

        // Add initial row
        this.addSOItemRow(matOptions);

        document.getElementById('btn-so-add-row').addEventListener('click', () => {
            this.addSOItemRow(matOptions);
        });

        document.getElementById('btn-submit-so').addEventListener('click', async () => {
            const customerId = document.getElementById('so-customer-select').value;
            if (!customerId) {
                this.showToast("Please choose a Customer.", 'error');
                return;
            }

            const rows = document.querySelectorAll('#so-items-table tbody tr');
            if (rows.length === 0) {
                this.showToast("At least one line item is required.", 'error');
                return;
            }

            const items = [];
            let valid = true;
            let overStock = false;

            rows.forEach(row => {
                const material_id = row.querySelector('.so-mat-select').value;
                const qty = parseFloat(row.querySelector('.so-qty-input').value);
                const unit_price = parseFloat(row.querySelector('.so-price-input').value);
                
                const selectedOpt = row.querySelector('.so-mat-select').selectedOptions[0];
                const availableStock = parseFloat(selectedOpt?.getAttribute('data-stock') || 0);

                if (!material_id || isNaN(qty) || qty <= 0 || isNaN(unit_price) || unit_price < 0) {
                    valid = false;
                } else if (qty > availableStock) {
                    overStock = true;
                } else {
                    items.push({ material_id, qty, unit_price });
                }
            });

            if (!valid) {
                this.showToast("Please complete all line item values correctly.", 'error');
                return;
            }
            if (overStock) {
                this.showToast("Cannot post sales order. Order quantity exceeds available warehouse stock.", 'error');
                return;
            }

            try {
                const res = await fetch('api.php?action=create_sales_order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ customer_id: customerId, items: items })
                });
                const data = await res.json();
                if (data.success) {
                    this.showToast(data.message, 'success');
                    this.closeModal();
                    this.navigate('sales_orders');
                } else {
                    this.showToast(data.message, 'error');
                }
            } catch (err) {
                this.showToast("Sales contract generation failed", 'error');
            }
        });
    },

    addSOItemRow(matOptions) {
        const tbody = document.querySelector('#so-items-table tbody');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <select class="fiori-select so-mat-select" style="padding:6px; font-size:12px;">
                    <option value="">-- Select --</option>
                    ${matOptions}
                </select>
            </td>
            <td>
                <span class="stock-indicator" style="font-size:11px; font-weight:600; color:var(--sap-text-muted);">Stock: 0</span>
            </td>
            <td><input type="number" class="fiori-input so-qty-input" value="1" min="0.1" step="any" style="padding:6px; font-size:12px;"></td>
            <td><input type="number" class="fiori-input so-price-input" value="0" min="0" step="1" style="padding:6px; font-size:12px;"></td>
            <td style="text-align:right; font-weight:600; font-size:12px;" class="row-subtotal">Rp 0</td>
            <td><button class="fiori-modal-close remove-row-btn" style="color:var(--sap-error); font-size:16px;">&times;</button></td>
        `;

        tbody.appendChild(tr);

        const matSelect = tr.querySelector('.so-mat-select');
        const stockIndicator = tr.querySelector('.stock-indicator');
        const qtyInput = tr.querySelector('.so-qty-input');
        const priceInput = tr.querySelector('.so-price-input');
        const subtotalTd = tr.querySelector('.row-subtotal');
        const removeBtn = tr.querySelector('.remove-row-btn');

        const updateRowSubtotal = () => {
            const qty = parseFloat(qtyInput.value) || 0;
            const price = parseFloat(priceInput.value) || 0;
            subtotalTd.innerText = 'Rp ' + this.formatNumber(qty * price);

            // Stock Check highlighting
            const selectedOpt = matSelect.options[matSelect.selectedIndex];
            if (selectedOpt && selectedOpt.value) {
                const stock = parseFloat(selectedOpt.getAttribute('data-stock')) || 0;
                if (qty > stock) {
                    qtyInput.style.borderColor = 'var(--sap-error)';
                    qtyInput.style.backgroundColor = 'var(--sap-error-bg)';
                    stockIndicator.style.color = 'var(--sap-error)';
                } else {
                    qtyInput.style.borderColor = '';
                    qtyInput.style.backgroundColor = '';
                    stockIndicator.style.color = 'var(--sap-success)';
                }
            }
        };

        matSelect.addEventListener('change', () => {
            const selectedOpt = matSelect.options[matSelect.selectedIndex];
            if (selectedOpt && selectedOpt.value) {
                const stock = parseFloat(selectedOpt.getAttribute('data-stock')) || 0;
                const stdCost = parseFloat(selectedOpt.getAttribute('data-cost')) || 0;
                
                stockIndicator.innerText = `Available: ${stock}`;
                // Set initial price standard cost + 30% markup as default sales price
                priceInput.value = (stdCost * 1.3).toFixed(2);
                
                updateRowSubtotal();
            } else {
                stockIndicator.innerText = `Stock: 0`;
                stockIndicator.style.color = 'var(--sap-text-muted)';
            }
        });

        qtyInput.addEventListener('input', updateRowSubtotal);
        priceInput.addEventListener('input', updateRowSubtotal);
        removeBtn.addEventListener('click', () => tr.remove());
    },

    // MANUAL JOURNAL ENTRY MODAL
    showManualJournalModal() {
        const assetOptions = this.state.financials.gl_accounts.map(acc => `<option value="${acc.code}">${acc.code} - ${acc.name} (${acc.type})</option>`).join('');

        const body = `
            <form id="form-manual-journal">
                <div class="fiori-form-group">
                    <label class="fiori-label">Debit General Ledger Account</label>
                    <select name="debit_acc" class="fiori-select" required>
                        <option value="">-- Choose Account --</option>
                        ${assetOptions}
                    </select>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Credit General Ledger Account</label>
                    <select name="credit_acc" class="fiori-select" required>
                        <option value="">-- Choose Account --</option>
                        ${assetOptions}
                    </select>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Posting Amount (Rp)</label>
                    <input type="number" step="1" min="1" name="amount" class="fiori-input" placeholder="0" required>
                </div>
                <div class="fiori-form-group">
                    <label class="fiori-label">Journal Narration / Description</label>
                    <input type="text" name="description" class="fiori-input" placeholder="Write reason for posting..." required>
                </div>
            </form>
        `;

        const footer = `
            <button class="fiori-btn fiori-btn-secondary" onclick="App.closeModal()">Cancel</button>
            <button class="fiori-btn" id="btn-post-jv" style="background-color:#4f46e5;">Post Journal Voucher</button>
        `;

        this.showModal("Post Manual Journal Voucher (JV)", body, footer);

        document.getElementById('btn-post-jv').addEventListener('click', async () => {
            const form = document.getElementById('form-manual-journal');
            if (!form.reportValidity()) return;

            const formData = new FormData(form);
            const payload = Object.fromEntries(formData.entries());

            if (payload.debit_acc === payload.credit_acc) {
                this.showToast("Debit and Credit accounts must be different.", 'error');
                return;
            }

            try {
                const res = await fetch('api.php?action=post_manual_journal', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (data.success) {
                    this.showToast(data.message, 'success');
                    this.closeModal();
                    this.navigate('financials');
                } else {
                    this.showToast(data.message, 'error');
                }
            } catch (err) {
                this.showToast("Failed to connect to ERP Core", 'error');
            }
        });
    },

    // ----------------------------------------------------
    // TOAST NOTIFICATIONS & FORMATTERS
    // ----------------------------------------------------
    showToast(message, type = 'success') {
        let toast = document.getElementById('sap-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'sap-toast';
            toast.className = 'fiori-toast';
            document.body.appendChild(toast);
        }

        toast.innerText = message;
        toast.className = 'fiori-toast'; // Reset
        if (type === 'error') {
            toast.classList.add('toast-error');
        } else {
            toast.classList.add('toast-success');
        }

        setTimeout(() => toast.classList.add('active'), 50);

        setTimeout(() => {
            toast.classList.remove('active');
        }, 3500);
    },

    formatNumber(num) {
        return parseFloat(num).toLocaleString('id-ID', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        });
    }
};

// Bootstrap application on page load
window.addEventListener('DOMContentLoaded', () => App.init());
