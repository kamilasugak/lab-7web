<?php
// Скрипт для отримання логів для відображення (Вимога h)

header('Content-Type: application/json');

$logFile = 'ws7_server_log.json';

// Функція для читання логів
function readLogs($file) {
    if (!file_exists($file) || filesize($file) === 0) {
        return [];
    }
    $json = file_get_contents($file);
    return json_decode($json, true) ?: [];
}

// Очищення файлу логів після зчитування для наступного запуску (опціонально)
// Це забезпечить, що в таблиці будуть лише логи останнього сеансу
// file_put_contents($logFile, json_encode([])); 

$allLogs = readLogs($logFile);

// Фільтруємо лише логи 'immediate', оскільки вони імітують "негайний" спосіб.
// У реальному житті, можливо, потрібно буде обробляти і final_log,
// але для вимоги порівняння достатньо immediate, або ж потрібно використовувати інший файл для final_log.
$serverLogs = array_filter($allLogs, function($log) {
    return $log['type'] === 'immediate';
});

// Переіндексуємо масив для коректного відображення в JS
$serverLogs = array_values($serverLogs);

echo json_encode([
    'status' => 'success',
    'serverLogs' => $serverLogs
]);
?>