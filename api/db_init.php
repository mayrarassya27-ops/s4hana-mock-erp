<?php
// SAP S/4HANA Mock ERP - Data Seeding Script
require_once __DIR__ . '/db.php';

function seed_database($db) {
    // Initial schema build
    init_database_schema($db);

    // 1. Seed GL Accounts
    $gl_accounts = [
        [100000, 'Bank / Cash Account', 'Asset'],
        [120000, 'Accounts Receivable (A/R)', 'Asset'],
        [140000, 'Inventory - Raw & Trading Goods', 'Asset'],
        [210000, 'Accounts Payable (A/P)', 'Liability'],
        [300000, 'Retained Earnings / Equity', 'Equity'],
        [400000, 'Cost of Goods Sold (COGS)', 'Expense'],
        [800000, 'Sales Revenue', 'Revenue']
    ];

    $stmt = $db->prepare("INSERT OR IGNORE INTO gl_accounts (code, name, type) VALUES (?, ?, ?)");
    foreach ($gl_accounts as $acc) {
        $stmt->execute($acc);
    }

    // 2. Seed Materials Master
    $materials = [
        ['MAT-100', 'Raw Steel Bar', 'Structural steel bar (length: 6m)', 'PC', 150, 150000],
        ['MAT-200', 'Premium Gear Box', 'High torque industrial gearbox', 'PC', 40, 450000],
        ['MAT-300', 'Aluminum Sheet', 'Al-6061 Grade sheet 4x8 ft', 'PC', 80, 250000],
        ['MAT-400', 'Copper Winding Wire', 'Enameled copper wire for coils', 'KG', 200, 125000]
    ];

    // Check if empty
    $count = $db->query("SELECT COUNT(*) FROM materials")->fetchColumn();
    if ($count == 0) {
        $stmt = $db->prepare("INSERT INTO materials (code, name, description, unit, stock_qty, standard_cost) VALUES (?, ?, ?, ?, ?, ?)");
        foreach ($materials as $mat) {
            $stmt->execute($mat);
        }
        
        // Let's seed initial accounting entries for the opening stock of materials
        // Total value:
        // MAT-100: 150 * Rp 150.000 = Rp 22.500.000
        // MAT-200: 40 * Rp 450.000 = Rp 18.000.000
        // MAT-300: 80 * Rp 250.000 = Rp 20.000.000
        // MAT-400: 200 * Rp 125.000 = Rp 25.000.000
        // Total Inventory Asset = Rp 85.500.000
        // Let's offset this with Equity / Retained Earnings
        $total_inventory_val = 85500000;
        
        $db->exec("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES 
            ('JV-100000', 'FI', '" . date('Y-m-d') . "', 'Initial stock balance upload', 140000, 300000, $total_inventory_val),
            ('JV-100000', 'FI', '" . date('Y-m-d') . "', 'Initial capital cash upload', 100000, 300000, 500000000)
        ");
    }

    // 3. Seed Vendors Master
    $vendors = [
        ['VEN-001', 'SteelCorp Industries Ltd.', 'sales@steelcorp.com', 'Industrial Zone A, Suite 4, Chicago IL'],
        ['VEN-002', 'Precision Machining Partners', 'contact@precisionmachining.com', 'Technology Park B, Building 12, San Jose CA'],
        ['VEN-003', 'Alumax Metals Inc.', 'supply@alumax.com', 'Logistics Blvd 10, Port of Tacoma WA']
    ];

    $count = $db->query("SELECT COUNT(*) FROM vendors")->fetchColumn();
    if ($count == 0) {
        $stmt = $db->prepare("INSERT INTO vendors (code, name, email, address) VALUES (?, ?, ?, ?)");
        foreach ($vendors as $v) {
            $stmt->execute($v);
        }
    }

    // 4. Seed Customers Master
    $customers = [
        ['CUS-001', 'Global Motors Corporation', 'procurement@globalmotors.com', 'Automotive Way 12, Detroit MI'],
        ['CUS-002', 'ElectroTech Solutions', 'buyers@electrotech.com', 'Cyber City Rd 45, Boston MA'],
        ['CUS-003', 'BuildRight Construction Ltd.', 'orders@buildright.com', 'Constructor Plaza 8, Dallas TX']
    ];

    $count = $db->query("SELECT COUNT(*) FROM customers")->fetchColumn();
    if ($count == 0) {
        $stmt = $db->prepare("INSERT INTO customers (code, name, email, address) VALUES (?, ?, ?, ?)");
        foreach ($customers as $c) {
            $stmt->execute($c);
        }
    }
}
?>
