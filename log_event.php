<?php
// Скрипт для негайного та кінцевого логування подій (Вимога b, c)

header('Content-Type: application/json');

// Встановлення коректного часового поясу (потрібно змінити на свій, або на UTC)
// Наприклад: 'Europe/Kyiv'
date_default_timezone_set('Europe/Kyiv'); 

// Шлях до файлу логів
$logFile = 'ws7_server_log.json';

// Функція для читання поточних логів
function readLogs($file) {
    if (!file_exists($file) || filesize($file) === 0) {
        return [];
    }
    $json = file_get_contents($file);
    return json_decode($json, true) ?: [];
}

// Функція для запису логів
function writeLogs($file, $logs) {
    file_put_contents($file, json_encode($logs, JSON_PRETTY_PRINT));
}

// Отримання JSON-даних з запиту
$data = json_decode(file_get_contents('php://input'), true);

if (empty($data) || !isset($data['action'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid request data.']);
    exit;
}

$action = $data['action'];
$currentLogs = readLogs($logFile);
$serverTime = date('Y-m-d H:i:s'); // Фіксування серверного часу

if ($action === 'immediate_log') {
    // 1. Негайне логування кожної події (Вимога b)
    
    // Додаємо інформацію про серверний час до події
    $logEntry = [
        'id' => $data['id'],
        'message' => $data['message'],
        'serverTime' => $serverTime,
        'localStorageTime' => $data['localStorageTime'],
        'type' => 'immediate'
    ];
    
    $currentLogs[] = $logEntry;
    writeLogs($logFile, $currentLogs);

    echo json_encode(['status' => 'success', 'serverTime' => $serverTime, 'message' => 'Event logged immediately.']);

} else if ($action === 'final_log') {
    // 2. Кінцеве логування акумульованих даних (Вимога c)

    if (isset($data['logs']) && is_array($data['logs'])) {
        foreach ($data['logs'] as $log) {
             // Додаємо інформацію про серверний час
            $logEntry = [
                'id' => $log['id'],
                'message' => $log['message'],
                'serverTime' => $serverTime, // Фіксуємо один час для всієї "пачки"
                'localStorageTime' => $log['localStorageTime'],
                'type' => 'final'
            ];
            $currentLogs[] = $logEntry;
        }
        writeLogs($logFile, $currentLogs);
        echo json_encode(['status' => 'success', 'serverTime' => $serverTime, 'message' => 'Final logs saved.']);
    } else {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'No logs array found for final logging.']);
    }

} else {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Unknown action.']);
}
?>