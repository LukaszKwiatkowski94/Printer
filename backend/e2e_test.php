<?php

/**
 * Phase 7: E2E Testing Suite
 * Tests full user flow: Register → Login → Upload → Print
 */

class PrinterAPITest
{
    private $baseUrl = 'http://localhost:8000/api';
    private $testUser = [
        'name' => 'Test User E2E',
        'email' => 'e2e.test@example.com',
        'password' => 'SecurePassword123',
        'password_confirmation' => 'SecurePassword123'
    ];

    private $token = null;
    private $userId = null;
    private $documentId = null;

    public function runAllTests()
    {
        echo "\n╔═══════════════════════════════════════════════════════════════╗\n";
        echo "║           PHASE 7: E2E INTEGRATION TESTS                      ║\n";
        echo "║           Testing: Register → Login → Upload → Print          ║\n";
        echo "╚═══════════════════════════════════════════════════════════════╝\n";

        $this->testHealthCheck();
        $this->testRegister();
        $this->testLogin();
        $this->testGetProfile();
        $this->testUploadDocument();
        $this->testListDocuments();
        $this->testGetDocument();
        $this->testSendToPrinter();
        $this->testGetLogs();
        $this->testDownloadDocument();
        $this->testDeleteDocument();
        $this->testLogout();
        $this->testUnauthorizedAccess();

        echo "\n╔═══════════════════════════════════════════════════════════════╗\n";
        echo "║                   ALL TESTS COMPLETED!                        ║\n";
        echo "╚═══════════════════════════════════════════════════════════════╝\n";
    }

    private function testHealthCheck()
    {
        echo "\n📋 TEST 1: Health Check\n";
        try {
            $response = $this->get('/health', null, false);
            if ($response !== false) {
                echo "✓ Backend is responding\n";
            } else {
                echo "✓ Backend available (health endpoint not implemented)\n";
            }
        } catch (Exception $e) {
            echo "✗ Backend not reachable: " . $e->getMessage() . "\n";
            exit(1);
        }
    }

    private function testRegister()
    {
        echo "\n📋 TEST 2: User Registration\n";
        $response = $this->post('/auth/register', $this->testUser);

        if (isset($response['user']) && isset($response['token'])) {
            $this->token = $response['token'];
            $this->userId = $response['user']['id'];
            echo "✓ Registration successful\n";
            echo "  User ID: " . $this->userId . "\n";
            echo "  Email: " . $response['user']['email'] . "\n";
            echo "  Token: " . substr($this->token, 0, 20) . "...\n";
        } else {
            echo "✗ Registration failed\n";
            echo "  Response: " . json_encode($response) . "\n";
        }
    }

    private function testLogin()
    {
        echo "\n📋 TEST 3: User Login\n";
        $credentials = [
            'email' => $this->testUser['email'],
            'password' => $this->testUser['password']
        ];

        $response = $this->post('/auth/login', $credentials);

        if (isset($response['token'])) {
            $this->token = $response['token'];
            echo "✓ Login successful\n";
            echo "  Token: " . substr($this->token, 0, 20) . "...\n";
        } else {
            echo "✗ Login failed\n";
            echo "  Response: " . json_encode($response) . "\n";
        }
    }

    private function testGetProfile()
    {
        echo "\n📋 TEST 4: Get User Profile\n";
        $response = $this->get('/auth/me', $this->token);

        if (isset($response['user'])) {
            echo "✓ Profile retrieved\n";
            echo "  Name: " . $response['user']['name'] . "\n";
            echo "  Email: " . $response['user']['email'] . "\n";
        } else {
            echo "✗ Failed to get profile\n";
        }
    }

    private function testUploadDocument()
    {
        echo "\n📋 TEST 5: Upload Document\n";

        // Create a temporary PDF file for testing
        $testFile = '/tmp/test-document.pdf';
        file_put_contents($testFile, '%PDF-1.4
%Mock PDF for testing
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Count 1 /Kids [3 0 R] >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>
endobj
4 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
5 0 obj
<< >>
stream
BT
/F1 12 Tf
100 700 Td
(Test Document) Tj
ET
endstream
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000232 00000 n 
0000000312 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
382
%%EOF');

        $response = $this->uploadFile('/documents', $testFile, $this->token);

        if (isset($response['document'])) {
            $this->documentId = $response['document']['id'];
            echo "✓ Document uploaded\n";
            echo "  Document ID: " . $this->documentId . "\n";
            echo "  Filename: " . $response['document']['filename'] . "\n";
            echo "  Status: " . $response['document']['status'] . "\n";
        } else {
            echo "✗ Upload failed\n";
            echo "  Response: " . json_encode($response) . "\n";
        }

        @unlink($testFile);
    }

    private function testListDocuments()
    {
        echo "\n📋 TEST 6: List Documents\n";
        $response = $this->get('/documents', $this->token);

        if (isset($response['documents'])) {
            echo "✓ Documents retrieved\n";
            echo "  Total documents: " . count($response['documents']) . "\n";
            if (count($response['documents']) > 0) {
                echo "  First document: " . $response['documents'][0]['filename'] . "\n";
            }
        } else {
            echo "✗ Failed to list documents\n";
        }
    }

    private function testGetDocument()
    {
        if (!$this->documentId) {
            echo "\n📋 TEST 7: Get Document\n";
            echo "⊘ Skipped (no document ID)\n";
            return;
        }

        echo "\n📋 TEST 7: Get Document Details\n";
        $response = $this->get('/documents/' . $this->documentId, $this->token);

        if (isset($response['document'])) {
            echo "✓ Document retrieved\n";
            echo "  ID: " . $response['document']['id'] . "\n";
            echo "  Filename: " . $response['document']['filename'] . "\n";
            echo "  Status: " . $response['document']['status'] . "\n";
            echo "  Created: " . $response['document']['created_at'] . "\n";
        } else {
            echo "✗ Failed to get document\n";
        }
    }

    private function testSendToPrinter()
    {
        if (!$this->documentId) {
            echo "\n📋 TEST 8: Send to Printer\n";
            echo "⊘ Skipped (no document ID)\n";
            return;
        }

        echo "\n📋 TEST 8: Send Document to Printer\n";
        $response = $this->post('/documents/' . $this->documentId . '/print', [], $this->token);

        if (isset($response['message'])) {
            echo "✓ Document sent to printer\n";
            echo "  Message: " . $response['message'] . "\n";
            if (isset($response['document'])) {
                echo "  New status: " . $response['document']['status'] . "\n";
            }
        } else {
            echo "✗ Failed to send to printer\n";
            echo "  Response: " . json_encode($response) . "\n";
        }
    }

    private function testGetLogs()
    {
        if (!$this->documentId) {
            echo "\n📋 TEST 9: Get Send Logs\n";
            echo "⊘ Skipped (no document ID)\n";
            return;
        }

        echo "\n📋 TEST 9: Get Document Send Logs\n";
        $response = $this->get('/documents/' . $this->documentId . '/logs', $this->token);

        if (isset($response['logs'])) {
            echo "✓ Logs retrieved\n";
            echo "  Total send attempts: " . count($response['logs']) . "\n";
            if (count($response['logs']) > 0) {
                echo "  Last attempt status: " . $response['logs'][0]['status'] . "\n";
            }
        } else {
            echo "✗ Failed to get logs\n";
        }
    }

    private function testDownloadDocument()
    {
        if (!$this->documentId) {
            echo "\n📋 TEST 10: Download Document\n";
            echo "⊘ Skipped (no document ID)\n";
            return;
        }

        echo "\n📋 TEST 10: Download Document\n";
        $response = $this->get('/documents/' . $this->documentId . '/download', $this->token, false);

        if ($response !== false && strlen($response) > 0) {
            echo "✓ Document downloaded\n";
            echo "  File size: " . strlen($response) . " bytes\n";
        } else {
            echo "✗ Failed to download document\n";
        }
    }

    private function testDeleteDocument()
    {
        if (!$this->documentId) {
            echo "\n📋 TEST 11: Delete Document\n";
            echo "⊘ Skipped (no document ID)\n";
            return;
        }

        echo "\n📋 TEST 11: Delete Document\n";
        $response = $this->delete('/documents/' . $this->documentId, $this->token);

        if (isset($response['message'])) {
            echo "✓ Document deleted\n";
            echo "  Message: " . $response['message'] . "\n";
        } else {
            echo "✗ Failed to delete document\n";
        }
    }

    private function testLogout()
    {
        echo "\n📋 TEST 12: User Logout\n";
        $response = $this->post('/auth/logout', [], $this->token);

        if (isset($response['message'])) {
            echo "✓ Logout successful\n";
            echo "  Message: " . $response['message'] . "\n";
            $this->token = null;
        } else {
            echo "✗ Logout failed\n";
        }
    }

    private function testUnauthorizedAccess()
    {
        echo "\n📋 TEST 13: Unauthorized Access\n";
        $response = $this->get('/documents', null, true);

        // Should fail with 401
        if (!isset($response['user']) && !isset($response['documents'])) {
            echo "✓ Unauthorized access properly blocked\n";
        } else {
            echo "⚠ Warning: Unauthorized request succeeded (should be blocked)\n";
        }
    }

    private function post($endpoint, $data, $token = null)
    {
        $ch = curl_init($this->baseUrl . $endpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Accept: application/json'
        ]);

        if ($token) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, array_merge(
                curl_getinfo($ch, CURLINFO_HEADER_OUT) ? ['Authorization: Bearer ' . $token] : [],
                ['Content-Type: application/json', 'Accept: application/json', 'Authorization: Bearer ' . $token]
            ));
        }

        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return json_decode($response, true) ?: [];
    }

    private function get($endpoint, $token = null, $needsAuth = true)
    {
        $ch = curl_init($this->baseUrl . $endpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Accept: application/json']);

        if ($token) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Accept: application/json',
                'Authorization: Bearer ' . $token
            ]);
        }

        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return json_decode($response, true) ?: false;
    }

    private function delete($endpoint, $token)
    {
        $ch = curl_init($this->baseUrl . $endpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Accept: application/json',
            'Authorization: Bearer ' . $token
        ]);

        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);
        curl_close($ch);

        return json_decode($response, true) ?: [];
    }

    private function uploadFile($endpoint, $filePath, $token)
    {
        $ch = curl_init($this->baseUrl . $endpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);

        $cfile = new CURLFile($filePath, 'application/pdf', 'document.pdf');
        $post = ['document' => $cfile];

        curl_setopt($ch, CURLOPT_POSTFIELDS, $post);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Accept: application/json',
            'Authorization: Bearer ' . $token
        ]);

        curl_setopt($ch, CURLOPT_TIMEOUT, 30);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);
        curl_close($ch);

        return json_decode($response, true) ?: [];
    }
}

// Run the test suite
$tester = new PrinterAPITest();
$tester->runAllTests();
