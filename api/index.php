<?php
// SAP S/4HANA Mock ERP - Entry Point
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/db_init.php';

// Auto-bootstrap SQLite database schema & seeds on first visit
try {
    seed_database($db);
} catch (Exception $e) {
    die("ERP System Bootstrap Error: " . $e->getMessage());
}

$request_uri = $_SERVER['REQUEST_URI'] ?? '';
$is_api_subfolder = false;
$path_parts = explode('/', trim(parse_url($request_uri, PHP_URL_PATH), '/'));
if (in_array('api', $path_parts)) {
    $is_api_subfolder = true;
}
$asset_prefix = $is_api_subfolder ? '../' : '';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SAP S/4HANA Cloud - Fiori Launchpad</title>
    
    <!-- Bootstrap Icons -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    
    <!-- Custom SAP Fiori Horizon Stylesheet -->
    <link rel="stylesheet" href="<?php echo $asset_prefix; ?>assets/css/fiori.css">
</head>
<body>

    <!-- SAP Fiori Shell Bar (Header) -->
    <header class="sap-shell">
        <div class="sap-shell-left">
            <div class="sap-shell-logo">
                <i class="bi bi-box-fill" style="color: #0a6ed1;"></i> SAP <span>S/4HANA Cloud</span>
            </div>
            <div class="sap-shell-system">S4H CLIENT 100</div>
        </div>
        
        <div class="sap-shell-right">
            <!-- Theme Toggle Button -->
            <button class="theme-toggle-btn" id="theme-toggle" title="Toggle Horizon Light/Dark Theme">
                <i class="bi bi-moon-fill"></i>
            </button>
            
            <!-- User Status / Profile -->
            <span style="font-size: 13px; font-weight: 500; opacity: 0.9;">ERPADMIN</span>
            <div class="sap-user-avatar" title="ERP System Administrator">EA</div>
        </div>
    </header>

    <!-- Main Container -->
    <div class="sap-container">
        
        <!-- Fiori Sidebar Navigation -->
        <aside class="sap-sidebar">
            <!-- Navigation Group: Launchpad -->
            <div class="sap-nav-group">
                <div class="sap-nav-title">Launchpad</div>
                <a href="#" class="sap-nav-item active" data-view="dashboard">
                    <i class="bi bi-grid-3x3-gap-fill sap-nav-icon"></i> Home Dashboard
                </a>
            </div>

            <!-- Navigation Group: Materials Management -->
            <div class="sap-nav-group">
                <div class="sap-nav-title">Materials Management (MM)</div>
                <a href="#" class="sap-nav-item" data-view="materials">
                    <i class="bi bi-box-seam-fill sap-nav-icon"></i> Material Master
                </a>
                <a href="#" class="sap-nav-item" data-view="vendors">
                    <i class="bi bi-truck-flatbed sap-nav-icon"></i> Supplier Directory
                </a>
                <a href="#" class="sap-nav-item" data-view="purchase_orders">
                    <i class="bi bi-file-earmark-arrow-down sap-nav-icon"></i> Purchase Orders
                </a>
            </div>

            <!-- Navigation Group: Sales & Distribution -->
            <div class="sap-nav-group">
                <div class="sap-nav-title">Sales & Distribution (SD)</div>
                <a href="#" class="sap-nav-item" data-view="customers">
                    <i class="bi bi-people-fill sap-nav-icon"></i> Customer Directory
                </a>
                <a href="#" class="sap-nav-item" data-view="sales_orders">
                    <i class="bi bi-file-earmark-arrow-up sap-nav-icon"></i> Sales Orders
                </a>
            </div>

            <!-- Navigation Group: Financials -->
            <div class="sap-nav-group">
                <div class="sap-nav-title">Financial Accounting (FI)</div>
                <a href="#" class="sap-nav-item" data-view="financials">
                    <i class="bi bi-calculator-fill sap-nav-icon"></i> General Ledger
                </a>
            </div>
        </aside>

        <!-- Dynamic Workspace Content Area -->
        <main class="sap-workspace" id="sap-workspace">
            <!-- JS dynamic content injected here -->
        </main>
        
    </div>

    <!-- SPA Application Controller -->
    <script src="<?php echo $asset_prefix; ?>assets/js/app.js"></script>
</body>
</html>
