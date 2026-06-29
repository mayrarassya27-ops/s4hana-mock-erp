<?php
// SAP S/4HANA Mock ERP - API Gateway
header('Content-Type: application/json');
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/db_init.php';

// Always seed/init database on API load
seed_database($db);

$action = $_GET['action'] ?? '';

// Helper response functions
function json_success($data, $message = 'Success') {
    echo json_encode(['success' => true, 'message' => $message, 'data' => $data]);
    exit;
}

function json_error($message, $code = 400) {
    http_response_code($code);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

// Read raw JSON body if it's sent
$inputData = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawBody = file_get_contents('php://input');
    if (!empty($rawBody)) {
        $inputData = json_decode($rawBody, true) ?? [];
    } else {
        $inputData = $_POST;
    }
}

// Function to generate sequential SAP-like document numbers
function generate_doc_number($db, $prefix, $table, $column) {
    $stmt = $db->query("SELECT $column FROM $table WHERE $column LIKE '$prefix%' ORDER BY $column DESC LIMIT 1");
    $last = $stmt->fetchColumn();
    if ($last) {
        $num = intval(substr($last, strlen($prefix))) + 1;
    } else {
        $num = 1;
    }
    return $prefix . str_pad($num, 10, '0', STR_PAD_LEFT);
}

// Helper to calculate G/L Account balances
function get_gl_balances($db) {
    $stmt = $db->query("
        SELECT 
            g.code, 
            g.name, 
            g.type,
            COALESCE(SUM(CASE WHEN j.debit_acc = g.code THEN j.amount ELSE 0 END), 0) as total_debit,
            COALESCE(SUM(CASE WHEN j.credit_acc = g.code THEN j.amount ELSE 0 END), 0) as total_credit
        FROM gl_accounts g
        LEFT JOIN journal_entries j ON (j.debit_acc = g.code OR j.credit_acc = g.code)
        GROUP BY g.code
    ");
    $accounts = $stmt->fetchAll();
    
    $balances = [];
    foreach ($accounts as $acc) {
        $type = $acc['type'];
        if ($type === 'Asset' || $type === 'Expense') {
            $acc['balance'] = $acc['total_debit'] - $acc['total_credit'];
        } else {
            $acc['balance'] = $acc['total_credit'] - $acc['total_debit'];
        }
        $balances[$acc['code']] = $acc;
    }
    return $balances;
}

switch ($action) {
    // ----------------------------------------------------
    // DASHBOARD & SUMMARY DATA
    // ----------------------------------------------------
    case 'get_dashboard_stats':
        try {
            $balances = get_gl_balances($db);
            
            // Materials count & inventory value
            $total_materials = $db->query("SELECT COUNT(*) FROM materials")->fetchColumn();
            $inv_value = $balances[140000]['balance'] ?? 0.00;
            
            // Order counts
            $open_pos = $db->query("SELECT COUNT(*) FROM purchase_orders WHERE status = 'Open'")->fetchColumn();
            $total_sales_count = $db->query("SELECT COUNT(*) FROM sales_orders")->fetchColumn();
            
            // Financial Metrics
            $cash_balance = $balances[100000]['balance'] ?? 0.00;
            $ar_balance = $balances[120000]['balance'] ?? 0.00;
            $ap_balance = $balances[210000]['balance'] ?? 0.00;
            $revenue = $balances[800000]['balance'] ?? 0.00;
            $cogs = $balances[400000]['balance'] ?? 0.00;
            $net_profit = $revenue - $cogs;
            
            // Recent Journals
            $stmt = $db->query("SELECT * FROM journal_entries ORDER BY id DESC LIMIT 5");
            $recent_journals = $stmt->fetchAll();

            json_success([
                'total_materials' => $total_materials,
                'inventory_value' => $inv_value,
                'open_pos' => $open_pos,
                'total_sales_count' => $total_sales_count,
                'cash_balance' => $cash_balance,
                'ar_balance' => $ar_balance,
                'ap_balance' => $ap_balance,
                'revenue' => $revenue,
                'cogs' => $cogs,
                'net_profit' => $net_profit,
                'recent_journals' => $recent_journals
            ]);
        } catch (PDOException $e) {
            json_error("Failed to load dashboard statistics: " . $e->getMessage());
        }
        break;

    // ----------------------------------------------------
    // MASTER DATA ENDPOINTS
    // ----------------------------------------------------
    case 'get_materials':
        try {
            $materials = $db->query("SELECT * FROM materials ORDER BY code ASC")->fetchAll();
            json_success($materials);
        } catch (PDOException $e) {
            json_error($e->getMessage());
        }
        break;

    case 'add_material':
        try {
            if (empty($inputData['code']) || empty($inputData['name']) || empty($inputData['unit'])) {
                json_error("Missing required fields.");
            }
            $stmt = $db->prepare("INSERT INTO materials (code, name, description, unit, stock_qty, standard_cost) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                strtoupper($inputData['code']),
                $inputData['name'],
                $inputData['description'] ?? '',
                strtoupper($inputData['unit']),
                floatval($inputData['stock_qty'] ?? 0),
                floatval($inputData['standard_cost'] ?? 0)
            ]);
            
            // If they input initial stock, post opening balance to FI
            $qty = floatval($inputData['stock_qty'] ?? 0);
            $cost = floatval($inputData['standard_cost'] ?? 0);
            if ($qty > 0 && $cost > 0) {
                $total_val = $qty * $cost;
                $db->exec("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES 
                    ('JV-INIT', 'FI', '" . date('Y-m-d') . "', 'Initial stock for " . strtoupper($inputData['code']) . "', 140000, 300000, $total_val)
                ");
            }
            json_success(null, "Material created successfully");
        } catch (PDOException $e) {
            json_error("Duplicate material code or database error: " . $e->getMessage());
        }
        break;

    case 'get_vendors':
        try {
            $vendors = $db->query("SELECT * FROM vendors ORDER BY code ASC")->fetchAll();
            json_success($vendors);
        } catch (PDOException $e) {
            json_error($e->getMessage());
        }
        break;

    case 'add_vendor':
        try {
            if (empty($inputData['code']) || empty($inputData['name'])) {
                json_error("Missing required fields.");
            }
            $stmt = $db->prepare("INSERT INTO vendors (code, name, email, address) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                strtoupper($inputData['code']),
                $inputData['name'],
                $inputData['email'] ?? '',
                $inputData['address'] ?? ''
            ]);
            json_success(null, "Vendor created successfully");
        } catch (PDOException $e) {
            json_error("Duplicate vendor code or database error: " . $e->getMessage());
        }
        break;

    case 'get_customers':
        try {
            $customers = $db->query("SELECT * FROM customers ORDER BY code ASC")->fetchAll();
            json_success($customers);
        } catch (PDOException $e) {
            json_error($e->getMessage());
        }
        break;

    case 'add_customer':
        try {
            if (empty($inputData['code']) || empty($inputData['name'])) {
                json_error("Missing required fields.");
            }
            $stmt = $db->prepare("INSERT INTO customers (code, name, email, address) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                strtoupper($inputData['code']),
                $inputData['name'],
                $inputData['email'] ?? '',
                $inputData['address'] ?? ''
            ]);
            json_success(null, "Customer created successfully");
        } catch (PDOException $e) {
            json_error("Duplicate customer code or database error: " . $e->getMessage());
        }
        break;

    // ----------------------------------------------------
    // MATERIALS MANAGEMENT (MM) - TRANSACTION ENDPOINTS
    // ----------------------------------------------------
    case 'get_purchase_orders':
        try {
            $pos = $db->query("
                SELECT p.*, v.name as vendor_name 
                FROM purchase_orders p
                JOIN vendors v ON p.vendor_id = v.id
                ORDER BY p.po_number DESC
            ")->fetchAll();
            
            foreach ($pos as &$po) {
                $stmt = $db->prepare("
                    SELECT pi.*, m.code as material_code, m.name as material_name 
                    FROM po_items pi
                    JOIN materials m ON pi.material_id = m.id
                    WHERE pi.po_id = ?
                ");
                $stmt->execute([$po['id']]);
                $po['items'] = $stmt->fetchAll();
            }
            json_success($pos);
        } catch (PDOException $e) {
            json_error($e->getMessage());
        }
        break;

    case 'create_purchase_order':
        try {
            if (empty($inputData['vendor_id']) || empty($inputData['items'])) {
                json_error("Vendor and at least one item are required.");
            }
            
            $db->beginTransaction();
            
            $po_number = generate_doc_number($db, 'PO-', 'purchase_orders', 'po_number');
            $vendor_id = intval($inputData['vendor_id']);
            $po_date = date('Y-m-d');
            
            // Calculate total amount
            $total_amount = 0;
            foreach ($inputData['items'] as $item) {
                $total_amount += floatval($item['qty']) * floatval($item['unit_price']);
            }
            
            // Insert PO
            $stmt = $db->prepare("INSERT INTO purchase_orders (po_number, vendor_id, po_date, status, total_amount) VALUES (?, ?, ?, 'Open', ?)");
            $stmt->execute([$po_number, $vendor_id, $po_date, $total_amount]);
            $po_id = $db->lastInsertId();
            
            // Insert Items
            $stmtItem = $db->prepare("INSERT INTO po_items (po_id, material_id, qty, unit_price) VALUES (?, ?, ?, ?)");
            foreach ($inputData['items'] as $item) {
                $stmtItem->execute([
                    $po_id,
                    intval($item['material_id']),
                    floatval($item['qty']),
                    floatval($item['unit_price'])
                ]);
            }
            
            $db->commit();
            json_success(['po_number' => $po_number], "Purchase Order $po_number created successfully");
        } catch (Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            json_error("Failed to create Purchase Order: " . $e->getMessage());
        }
        break;

    case 'goods_receipt':
        try {
            if (empty($inputData['po_id'])) {
                json_error("Purchase Order ID is required.");
            }
            
            $po_id = intval($inputData['po_id']);
            
            $db->beginTransaction();
            
            // Fetch PO Details
            $stmt = $db->prepare("SELECT * FROM purchase_orders WHERE id = ?");
            $stmt->execute([$po_id]);
            $po = $stmt->fetch();
            
            if (!$po) {
                json_error("Purchase Order not found.");
            }
            if ($po['status'] !== 'Open') {
                json_error("Goods Receipt has already been posted for this PO.");
            }
            
            // Fetch PO Items
            $stmtItems = $db->prepare("SELECT * FROM po_items WHERE po_id = ?");
            $stmtItems->execute([$po_id]);
            $items = $stmtItems->fetchAll();
            
            $gr_doc = generate_doc_number($db, 'GR-', 'journal_entries', 'doc_number');
            $posting_date = date('Y-m-d');
            
            // Update stock quantities & post financial records
            foreach ($items as $item) {
                // Increment material stock
                $stmtUpdateStock = $db->prepare("UPDATE materials SET stock_qty = stock_qty + ? WHERE id = ?");
                $stmtUpdateStock->execute([$item['qty'], $item['material_id']]);
                
                // Fetch material details for description
                $stmtMat = $db->prepare("SELECT code, name FROM materials WHERE id = ?");
                $stmtMat->execute([$item['material_id']]);
                $mat = $stmtMat->fetch();
                
                $item_total = $item['qty'] * $item['unit_price'];
                
                // Accounting: Debit Inventory (140000), Credit Accounts Payable (210000)
                $desc = "Goods Receipt PO " . $po['po_number'] . " - " . $mat['code'];
                $stmtJournal = $db->prepare("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES (?, 'GR', ?, ?, 140000, 210000, ?)");
                $stmtJournal->execute([$gr_doc, $posting_date, $desc, $item_total]);
            }
            
            // Mark PO as Completed / Received
            $stmtUpdatePO = $db->prepare("UPDATE purchase_orders SET status = 'Received' WHERE id = ?");
            $stmtUpdatePO->execute([$po_id]);
            
            $db->commit();
            json_success(null, "Goods Receipt posted successfully. Material stock updated and accounting journal recorded.");
        } catch (Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            json_error("Failed to post Goods Receipt: " . $e->getMessage());
        }
        break;

    case 'pay_vendor':
        try {
            if (empty($inputData['po_id'])) {
                json_error("Purchase Order ID is required.");
            }
            
            $po_id = intval($inputData['po_id']);
            
            $db->beginTransaction();
            
            $po = $db->query("SELECT * FROM purchase_orders WHERE id = $po_id")->fetch();
            if (!$po || $po['status'] !== 'Received') {
                json_error("Purchase Order must be in 'Received' status to pay.");
            }
            
            $pmt_doc = generate_doc_number($db, 'PV-', 'journal_entries', 'doc_number');
            $posting_date = date('Y-m-d');
            
            // Check cash balance to see if we can pay
            $balances = get_gl_balances($db);
            $cash = $balances[100000]['balance'] ?? 0.00;
            if ($cash < $po['total_amount']) {
                json_error("Insufficient cash in Bank/Cash Account to pay this supplier. Cash: Rp " . number_format($cash, 0, ',', '.') . ", PO Amount: Rp " . number_format($po['total_amount'], 0, ',', '.'));
            }
            
            // Accounting: Debit Accounts Payable (210000), Credit Bank/Cash (100000)
            $desc = "Vendor Payment PO " . $po['po_number'];
            $stmt = $db->prepare("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES (?, 'FI', ?, ?, 210000, 100000, ?)");
            $stmt->execute([$pmt_doc, $posting_date, $desc, $po['total_amount']]);
            
            // Set status to Invoiced/Paid
            $db->exec("UPDATE purchase_orders SET status = 'Invoiced' WHERE id = $po_id");
            
            $db->commit();
            json_success(null, "Supplier paid. Cash reduced and Accounts Payable balance settled.");
        } catch (Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            json_error("Failed to process payment: " . $e->getMessage());
        }
        break;

    // ----------------------------------------------------
    // SALES & DISTRIBUTION (SD) - TRANSACTION ENDPOINTS
    // ----------------------------------------------------
    case 'get_sales_orders':
        try {
            $sos = $db->query("
                SELECT s.*, c.name as customer_name 
                FROM sales_orders s
                JOIN customers c ON s.customer_id = c.id
                ORDER BY s.so_number DESC
            ")->fetchAll();
            
            foreach ($sos as &$so) {
                $stmt = $db->prepare("
                    SELECT si.*, m.code as material_code, m.name as material_name 
                    FROM so_items si
                    JOIN materials m ON si.material_id = m.id
                    WHERE si.so_id = ?
                ");
                $stmt->execute([$so['id']]);
                $so['items'] = $stmt->fetchAll();
            }
            json_success($sos);
        } catch (PDOException $e) {
            json_error($e->getMessage());
        }
        break;

    case 'create_sales_order':
        try {
            if (empty($inputData['customer_id']) || empty($inputData['items'])) {
                json_error("Customer and at least one item are required.");
            }
            
            $db->beginTransaction();
            
            $customer_id = intval($inputData['customer_id']);
            $so_date = date('Y-m-d');
            $so_number = generate_doc_number($db, 'SO-', 'sales_orders', 'so_number');
            $sd_doc = generate_doc_number($db, 'SD-', 'journal_entries', 'doc_number');
            
            $total_revenue = 0;
            $total_cogs = 0;
            
            // Validate stocks and calculate prices
            $line_items = [];
            foreach ($inputData['items'] as $item) {
                $mat_id = intval($item['material_id']);
                $qty = floatval($item['qty']);
                $unit_price = floatval($item['unit_price']);
                
                // Fetch material
                $stmtMat = $db->prepare("SELECT * FROM materials WHERE id = ?");
                $stmtMat->execute([$mat_id]);
                $mat = $stmtMat->fetch();
                
                if (!$mat) {
                    json_error("Material ID $mat_id not found.");
                }
                
                if ($mat['stock_qty'] < $qty) {
                    json_error("Insufficient stock for {$mat['code']} ({$mat['name']}). Requested: $qty, Available: {$mat['stock_qty']}");
                }
                
                $item_revenue = $qty * $unit_price;
                $item_cogs = $qty * $mat['standard_cost'];
                
                $total_revenue += $item_revenue;
                $total_cogs += $item_cogs;
                
                $line_items[] = [
                    'material_id' => $mat_id,
                    'code' => $mat['code'],
                    'qty' => $qty,
                    'unit_price' => $unit_price,
                    'cogs' => $item_cogs,
                    'revenue' => $item_revenue
                ];
            }
            
            // Insert Sales Order (marked as Delivered directly, since it reduces stock instantly)
            $stmt = $db->prepare("INSERT INTO sales_orders (so_number, customer_id, so_date, status, total_amount) VALUES (?, ?, ?, 'Delivered', ?)");
            $stmt->execute([$so_number, $customer_id, $so_date, $total_revenue]);
            $so_id = $db->lastInsertId();
            
            // Insert items, update stock quantities, and record accounting
            $stmtSOItem = $db->prepare("INSERT INTO so_items (so_id, material_id, qty, unit_price) VALUES (?, ?, ?, ?)");
            $stmtUpdateStock = $db->prepare("UPDATE materials SET stock_qty = stock_qty - ? WHERE id = ?");
            
            foreach ($line_items as $item) {
                // Insert line item
                $stmtSOItem->execute([$so_id, $item['material_id'], $item['qty'], $item['unit_price']]);
                
                // Decrease stock
                $stmtUpdateStock->execute([$item['qty'], $item['material_id']]);
                
                // Accounting: Debit Accounts Receivable (120000), Credit Sales Revenue (800000)
                $descRev = "Sales Invoice $so_number - " . $item['code'];
                $stmtJournalRev = $db->prepare("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES (?, 'SD', ?, ?, 120000, 800000, ?)");
                $stmtJournalRev->execute([$sd_doc, $so_date, $descRev, $item['revenue']]);
                
                // Accounting: Debit Cost of Goods Sold (400000), Credit Inventory Asset (140000)
                $descCogs = "COGS for $so_number - " . $item['code'];
                $stmtJournalCogs = $db->prepare("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES (?, 'SD', ?, ?, 400000, 140000, ?)");
                $stmtJournalCogs->execute([$sd_doc, $so_date, $descCogs, $item['cogs']]);
            }
            
            $db->commit();
            json_success(['so_number' => $so_number], "Sales Order $so_number created & billed. Stock reduced and dual-entry accounting generated.");
        } catch (Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            json_error("Failed to execute sales transaction: " . $e->getMessage());
        }
        break;

    case 'receive_payment':
        try {
            if (empty($inputData['so_id'])) {
                json_error("Sales Order ID is required.");
            }
            
            $so_id = intval($inputData['so_id']);
            
            $db->beginTransaction();
            
            $so = $db->query("SELECT * FROM sales_orders WHERE id = $so_id")->fetch();
            if (!$so || $so['status'] !== 'Delivered') {
                json_error("Sales Order must be in 'Delivered' status to receive payment.");
            }
            
            $pmt_doc = generate_doc_number($db, 'RC-', 'journal_entries', 'doc_number');
            $posting_date = date('Y-m-d');
            
            // Accounting: Debit Bank/Cash (100000), Credit Accounts Receivable (120000)
            $desc = "Customer Payment Received SO " . $so['so_number'];
            $stmt = $db->prepare("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES (?, 'FI', ?, ?, 100000, 120000, ?)");
            $stmt->execute([$pmt_doc, $posting_date, $desc, $so['total_amount']]);
            
            // Set status to Invoiced / Paid
            $db->exec("UPDATE sales_orders SET status = 'Invoiced' WHERE id = $so_id");
            
            $db->commit();
            json_success(null, "Invoice payment received. Bank cash increased and customer A/R balance settled.");
        } catch (Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            json_error("Failed to process payment collection: " . $e->getMessage());
        }
        break;

    // ----------------------------------------------------
    // FINANCIAL ACCOUNTING (FI) REPORTS
    // ----------------------------------------------------
    case 'get_financial_reports':
        try {
            $balances = get_gl_balances($db);
            
            // General Ledger List
            $gl_list = array_values($balances);
            
            // Journal Entries Audit Log
            $journals = $db->query("SELECT * FROM journal_entries ORDER BY id DESC")->fetchAll();
            
            // Compile Balance Sheet
            $balance_sheet = [
                'assets' => [],
                'liabilities' => [],
                'equity' => [],
                'total_assets' => 0,
                'total_liabilities' => 0,
                'total_equity' => 0
            ];
            
            // Compile Profit & Loss (P&L)
            $p_and_l = [
                'revenues' => [],
                'expenses' => [],
                'total_revenue' => 0,
                'total_expense' => 0,
                'net_income' => 0
            ];
            
            foreach ($balances as $code => $acc) {
                $type = $acc['type'];
                $val = floatval($acc['balance']);
                
                if ($type === 'Asset') {
                    $balance_sheet['assets'][] = $acc;
                    $balance_sheet['total_assets'] += $val;
                } elseif ($type === 'Liability') {
                    $balance_sheet['liabilities'][] = $acc;
                    $balance_sheet['total_liabilities'] += $val;
                } elseif ($type === 'Equity') {
                    $balance_sheet['equity'][] = $acc;
                    $balance_sheet['total_equity'] += $val;
                } elseif ($type === 'Revenue') {
                    $p_and_l['revenues'][] = $acc;
                    $p_and_l['total_revenue'] += $val;
                } elseif ($type === 'Expense') {
                    $p_and_l['expenses'][] = $acc;
                    $p_and_l['total_expense'] += $val;
                }
            }
            
            // Net Income goes to Retained Earnings (Equity) on the fly for Balance Sheet balancing
            $net_income = $p_and_l['total_revenue'] - $p_and_l['total_expense'];
            $p_and_l['net_income'] = $net_income;
            
            // Add Net Income dynamically to Balance Sheet Equity
            $balance_sheet['equity'][] = [
                'code' => 'P&L',
                'name' => 'Current Year Net Profit / Loss',
                'type' => 'Equity',
                'balance' => $net_income
            ];
            $balance_sheet['total_equity'] += $net_income;

            json_success([
                'gl_accounts' => $gl_list,
                'journals' => $journals,
                'balance_sheet' => $balance_sheet,
                'p_and_l' => $p_and_l
            ]);
        } catch (PDOException $e) {
            json_error("Failed to load reports: " . $e->getMessage());
        }
        break;

    case 'post_manual_journal':
        try {
            if (empty($inputData['debit_acc']) || empty($inputData['credit_acc']) || empty($inputData['amount']) || empty($inputData['description'])) {
                json_error("All fields (Debit Account, Credit Account, Amount, Description) are required.");
            }
            
            $debit = intval($inputData['debit_acc']);
            $credit = intval($inputData['credit_acc']);
            $amount = floatval($inputData['amount']);
            $desc = $inputData['description'];
            $posting_date = date('Y-m-d');
            
            if ($debit === $credit) {
                json_error("Debit Account and Credit Account must be different.");
            }
            if ($amount <= 0) {
                json_error("Amount must be greater than zero.");
            }
            
            $jv_doc = generate_doc_number($db, 'JV-', 'journal_entries', 'doc_number');
            
            $stmt = $db->prepare("INSERT INTO journal_entries (doc_number, doc_type, posting_date, description, debit_acc, credit_acc, amount) VALUES (?, 'FI', ?, ?, ?, ?, ?)");
            $stmt->execute([$jv_doc, $posting_date, $desc, $debit, $credit, $amount]);
            
            json_success(null, "Manual journal entry posted successfully under $jv_doc");
        } catch (PDOException $e) {
            json_error("Failed to post journal entry: " . $e->getMessage());
        }
        break;

    default:
        json_error("Invalid or undefined API action: $action", 404);
}
?>
