<?php
// Initialize database for Phase 7 testing

$pdo = new PDO(
    'mysql:host=mysql;port=3306',
    'printer',
    'printer_local'
);

echo "\n=== Database Initialization ===\n";
echo "✓ MySQL connected\n";

// Create database if not exists
$pdo->exec("CREATE DATABASE IF NOT EXISTS printer");
echo "✓ Database 'printer' ready\n";

// Select database
$pdo->exec("USE printer");

// Execute SQL scripts
$scripts = [
    'database/scripts/001_create_users_table.sql',
    'database/scripts/002_create_documents_table.sql',
    'database/scripts/003_create_document_logs_table.sql',
    'database/scripts/init.sql'
];

foreach ($scripts as $script) {
    if (file_exists($script)) {
        $sql = file_get_contents($script);
        // Split multiple statements
        $statements = array_filter(array_map('trim', preg_split('/;(?=(?:[^\']*\'[^\']*\')*[^\']*$)/', $sql)));

        foreach ($statements as $stmt) {
            if (!empty($stmt)) {
                try {
                    $pdo->exec($stmt);
                } catch (Exception $e) {
                    // Some statements might fail if tables already exist, that's ok
                }
            }
        }
        echo "✓ Executed: $script\n";
    }
}

// Verify tables
$stmt = $pdo->query("SHOW TABLES");
$tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
echo "\n✓ Tables created:\n";
foreach ($tables as $table) {
    echo "  - $table\n";
}

// Show test data
echo "\n✓ Test Data Summary:\n";
$users = $pdo->query("SELECT COUNT(*) as cnt FROM users")->fetch(PDO::FETCH_ASSOC);
$docs = $pdo->query("SELECT COUNT(*) as cnt FROM documents")->fetch(PDO::FETCH_ASSOC);
$logs = $pdo->query("SELECT COUNT(*) as cnt FROM document_logs")->fetch(PDO::FETCH_ASSOC);

echo "  Users: " . $users['cnt'] . "\n";
echo "  Documents: " . $docs['cnt'] . "\n";
echo "  Document Logs: " . $logs['cnt'] . "\n";

// Show test users
echo "\n✓ Test Users:\n";
$testUsers = $pdo->query("SELECT id, name, email FROM users LIMIT 2");
foreach ($testUsers as $user) {
    echo "  - {$user['name']} ({$user['email']})\n";
}

echo "\n=== Database Ready for Testing ===\n";

$pdo = null;
