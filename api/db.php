<?php
// SAP S/4HANA Mock ERP - Database connection and schema setup
$is_vercel = getenv('VERCEL') || getenv('NOW_REGION') || isset($_SERVER['VERCEL_URL']);
if ($is_vercel) {
    define('DB_FILE', '/tmp/s4hana.db');
} else {
    define('DB_FILE', dirname(__DIR__) . '/s4hana.db');
}

try {
    // Open or create the SQLite database
    $db = new PDO('sqlite:' . DB_FILE);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    
    // Enable Foreign Key constraints in SQLite
    $db->exec('PRAGMA foreign_keys = ON;');
    
} catch (PDOException $e) {
    die("Database Connection Error: " . $e->getMessage());
}

// Function to initialize schema if not exists
function init_database_schema($db) {
    // 1. Materials Master Data (MM)
    $db->exec("CREATE TABLE IF NOT EXISTS materials (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        unit TEXT NOT NULL,
        stock_qty REAL DEFAULT 0,
        standard_cost REAL DEFAULT 0
    );");

    // 2. Vendors Master Data (MM)
    $db->exec("CREATE TABLE IF NOT EXISTS vendors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        email TEXT,
        address TEXT
    );");

    // 3. Customers Master Data (SD)
    $db->exec("CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        email TEXT,
        address TEXT
    );");

    // 4. Purchase Orders (MM - Procurement)
    $db->exec("CREATE TABLE IF NOT EXISTS purchase_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        po_number TEXT UNIQUE NOT NULL,
        vendor_id INTEGER NOT NULL,
        po_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Open', -- 'Open', 'Received', 'Invoiced'
        total_amount REAL DEFAULT 0,
        FOREIGN KEY (vendor_id) REFERENCES vendors(id)
    );");

    // 5. Purchase Order Line Items
    $db->exec("CREATE TABLE IF NOT EXISTS po_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        po_id INTEGER NOT NULL,
        material_id INTEGER NOT NULL,
        qty REAL NOT NULL,
        unit_price REAL NOT NULL,
        FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
        FOREIGN KEY (material_id) REFERENCES materials(id)
    );");

    // 6. Sales Orders (SD - Sales)
    $db->exec("CREATE TABLE IF NOT EXISTS sales_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        so_number TEXT UNIQUE NOT NULL,
        customer_id INTEGER NOT NULL,
        so_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Open', -- 'Open', 'Delivered', 'Invoiced'
        total_amount REAL DEFAULT 0,
        FOREIGN KEY (customer_id) REFERENCES customers(id)
    );");

    // 7. Sales Order Line Items
    $db->exec("CREATE TABLE IF NOT EXISTS so_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        so_id INTEGER NOT NULL,
        material_id INTEGER NOT NULL,
        qty REAL NOT NULL,
        unit_price REAL NOT NULL,
        FOREIGN KEY (so_id) REFERENCES sales_orders(id) ON DELETE CASCADE,
        FOREIGN KEY (material_id) REFERENCES materials(id)
    );");

    // 8. General Ledger Accounts (FI)
    $db->exec("CREATE TABLE IF NOT EXISTS gl_accounts (
        code INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL -- 'Asset', 'Liability', 'Equity', 'Revenue', 'Expense'
    );");

    // 9. Journal Entries (FI - Double-Entry Bookkeeping Ledger)
    $db->exec("CREATE TABLE IF NOT EXISTS journal_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doc_number TEXT NOT NULL, -- e.g., GR-100001, SD-200001
        doc_type TEXT NOT NULL, -- 'GR' (Goods Receipt), 'SD' (Sales Delivery), 'FI' (General Journal)
        posting_date TEXT NOT NULL,
        description TEXT NOT NULL,
        debit_acc INTEGER NOT NULL,
        credit_acc INTEGER NOT NULL,
        amount REAL NOT NULL,
        FOREIGN KEY (debit_acc) REFERENCES gl_accounts(code),
        FOREIGN KEY (credit_acc) REFERENCES gl_accounts(code)
    );");
}
?>
