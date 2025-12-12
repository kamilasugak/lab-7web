// =================================================================
// GLOBALS
// =================================================================
let animationInterval;
let isAnimating = false;
let eventCounter = 0;
let stepSize = 1; // Початковий крок (Вимога f)
let directionIndex = 0; // 0: Right, 1: Up, 2: Left, 3: Down (Вимога f)
const directions = [{ dx: 1, dy: 0 }, { dx: 0, dy: -1 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }]; // Right, Up, Left, Down
let currentQuadrant = 0; // Для відстеження заходу в квадрант

// DOM Elements
const work = document.getElementById('work');
const anim = document.getElementById('anim');
const square = document.getElementById('square');
const playButton = document.getElementById('play-button');
const startButton = document.getElementById('start-button');
const reloadButton = document.getElementById('reload-button');
const closeButton = document.getElementById('close-button');
const messagesDiv = document.getElementById('messages');
const originalContent = document.getElementById('block5-original-content');

// Geometry
let animWidth;
let animHeight;
const squareSize = 20;
let squareX;
let squareY;

// =================================================================
// EVENT LOGGING (Вимога h)
// =================================================================

/**
 * Логує подію: зберігає в LocalStorage та надсилає на сервер (негайне відправлення).
 * @param {string} message - Текстове повідомлення події.
 */
function logEvent(message) {
    eventCounter++;
    const localTime = new Date().toISOString();

    // 1. Створення об'єкта події
    const event = {
        id: eventCounter,
        message: message,
        localStorageTime: localTime
    };

    // 2. Логування в LocalStorage (Вимога c)
    let logs = JSON.parse(localStorage.getItem('ws7_logs')) || [];
    logs.push(event);
    localStorage.setItem('ws7_logs', JSON.stringify(logs));

    // 3. Негайне відправлення на сервер (Вимога b) - AJAX
    // Створення об'єкта для відправки, включаючи локальний час
    const serverPayload = {
        ...event,
        action: 'immediate_log',
    };
    sendToServer(serverPayload);

    // 4. Відображення повідомлення в 'controls' (Вимога h)
    const logItem = document.createElement('p');
    logItem.textContent = `${eventCounter}. [${new Date().toLocaleTimeString()}] ${message}`;
    // Вставляємо на початок, щоб нові повідомлення були зверху
    if (messagesDiv.children.length > 0) {
        messagesDiv.insertBefore(logItem, messagesDiv.firstChild);
    } else {
        messagesDiv.appendChild(logItem);
    }
}

/**
 * Імітація відправки даних на сервер (PHP).
 * @param {object} payload - Дані для відправки.
 */
function sendToServer(payload) {
    // URL скрипту для негайного логування
    let url = 'log_event.php';
    if (payload.action === 'final_log') {
        // URL скрипту для кінцевого логування
        url = 'log_final.php';
    }

    // Тут має бути fetch/XMLHttpRequest до PHP-скрипту
    // Оскільки ми не можемо запустити PHP, ми лише логуємо це в консолі.
    console.log(`[AJAX] Sending data to ${url}:`, payload);
    // Приклад реального виклику:
    /*
    fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
    })
    .then(response => response.json())
    .then(data => console.log('Server response:', data))
    .catch(error => console.error('Error sending to server:', error));
    */
}

// =================================================================
// QUADRANT CHECK
// =================================================================

/**
 * Перевіряє, в якому квадранті знаходиться квадрат, і логує, якщо він змінився.
 */
function checkQuadrant() {
    // Центр квадрата
    const centerX = squareX + squareSize / 2;
    const centerY = squareY + squareSize / 2;

    // Розміри квадрантів
    const halfWidth = animWidth / 2;
    const halfHeight = animHeight / 2;

    let newQuadrant;

    if (centerX < halfWidth) {
        if (centerY < halfHeight) {
            newQuadrant = 1; // Верхній лівий (UL)
        } else {
            newQuadrant = 3; // Нижній лівий (LL)
        }
    } else {
        if (centerY < halfHeight) {
            newQuadrant = 2; // Верхній правий (UR)
        } else {
            newQuadrant = 4; // Нижній правий (LR)
        }
    }

    if (newQuadrant !== currentQuadrant) {
        logEvent(`Захід квадрата в квадрант №${newQuadrant}`);
        currentQuadrant = newQuadrant;
    }
}

// =================================================================
// ANIMATION & MOVEMENT (Вимога f, i)
// =================================================================

/**
 * Визначає початкові розміри анімаційної області та встановлює квадрат.
 */
function initializeGeometry() {
    const workRect = work.getBoundingClientRect();
    animWidth = workRect.width - 10; // (Wmax - 10px) - горизонтальні падінги work
    animHeight = workRect.height - 50; // (Hmax - 50px) - висота controls

    // Встановлення розмірів для anim (через JS, оскільки CSS calc не завжди працює)
    anim.style.width = `${animWidth}px`;
    anim.style.height = `${animHeight}px`;

    // Початкова позиція (біля центру 'anim' у куті одного із умовних квадрантів - UL)
    // UL квадрант, кут ближче до центру
    const centerX = animWidth / 2;
    const centerY = animHeight / 2;

    // Кут UL квадранта ближче до центру: (centerX - squareSize) та (centerY - squareSize)
    squareX = centerX - squareSize;
    squareY = centerY - squareSize;

    square.style.left = `${squareX}px`;
    square.style.top = `${squareY}px`;

    stepSize = 1;
    directionIndex = 0; // Start: Right
    currentQuadrant = 1; // Початковий квадрант UL
}

/**
 * Обчислює наступний крок анімації.
 */
function moveSquare() {
    if (!isAnimating) return;

    // Оновлення позиції
    const { dx, dy } = directions[directionIndex];

    squareX += dx * stepSize;
    squareY += dy * stepSize;

    // 1. Перевірка на зіткнення зі стінками (Вимога f - зупинка анімації)
    const hitWall =
        squareX < 0 || // Ліва
        squareX + squareSize > animWidth || // Права
        squareY < 0 || // Верхня
        squareY + squareSize > animHeight; // Нижня

    if (hitWall) {
        // Відкат назад
        squareX -= dx * stepSize;
        squareY -= dy * stepSize;

        stopAnimation('Зупинка: дотик до стінки!');
        // Перехід до стану "Reload"
        startButton.style.display = 'none';
        reloadButton.style.display = 'inline-block';
        logEvent('Анімація зупинена (зіткнення зі стінкою).');
        return;
    }

    // 2. Оновлення позиції на екрані
    square.style.left = `${squareX}px`;
    square.style.top = `${squareY}px`;

    // 3. Логування кроку
    logEvent(`Крок: зміщення на ${stepSize}px. Напрямок: ${['Вправо', 'Вгору', 'Вліво', 'Вниз'][directionIndex]}`);

    // 4. Перевірка квадранта
    checkQuadrant();

    // 5. Оновлення кроку та напрямку (Вимога f - наростаючий крок та цикл)
    stepSize++; // Наростаючий крок
    directionIndex = (directionIndex + 1) % directions.length;
}

/**
 * Запускає анімаційний цикл.
 * @param {string} source - Джерело виклику (для логування).
 */
function startAnimation(source) {
    if (isAnimating) return;
    isAnimating = true;
    startButton.disabled = true; // start втрачає можливість натискання (Вимога g)
    logEvent(source);

    // Часовий проміжок для анімації (Вимога i) - наприклад, кожні 50 мс
    animationInterval = setInterval(moveSquare, 50);
}

/**
 * Зупиняє анімаційний цикл.
 * @param {string} source - Джерело виклику (для логування).
 */
function stopAnimation(source) {
    if (!isAnimating) return;
    clearInterval(animationInterval);
    isAnimating = false;
    startButton.disabled = false;
    logEvent(source);
}

// =================================================================
// BUTTON HANDLERS (Вимога d, g)
// =================================================================

// 1. PLAY / WORK Toggle (work у block5, play у block3)
playButton.addEventListener('click', () => {
    // Сховати оригінальний контент block5 і показати work
    if (work.style.display === 'none' || work.style.display === '') {
        work.style.display = 'block';
        originalContent.style.display = 'none';
        playButton.textContent = 'HIDE WS7';
        // Очищення та ініціалізація
        messagesDiv.innerHTML = '';
        document.getElementById('results-table-container').innerHTML = '';
        initializeGeometry(); // Встановлення початкових розмірів та позиції
        logEvent('Натиснуто кнопку PLAY. Робоче поле активовано.');
    } else {
        work.style.display = 'none';
        originalContent.style.display = 'block';
        playButton.textContent = 'PLAY WS7';
        stopAnimation('Натиснуто кнопку HIDE/PLAY. Анімацію зупинено.');
        // Видалення логів з LocalStorage після приховання
        // localStorage.removeItem('ws7_logs'); // Можливо, краще не видаляти, а лише приховати.
    }
});

// 2. START
startButton.addEventListener('click', () => {
    // Приховати reload, якщо він був видимим (хоча він і так буде прихованим)
    reloadButton.style.display = 'none';
    startButton.style.display = 'inline-block';
    startAnimation('Натиснуто кнопку START. Анімація почалась.');
});

// 3. RELOAD (Перехід до нової стартової позиції та повернення кнопки START)
reloadButton.addEventListener('click', () => {
    initializeGeometry(); // Нові початкові параметри

    // Перехід до стану "Start"
    reloadButton.style.display = 'none';
    startButton.style.display = 'inline-block';
    startButton.disabled = false;

    logEvent('Натиснуто кнопку RELOAD. Квадрат встановлено на нову стартову позицію.');
});

// 4. CLOSE (work зникає, відображаються результати)
closeButton.addEventListener('click', () => {
    stopAnimation('Натиснуто кнопку CLOSE. Збереження даних і вихід.');

    // a) Зчитування з LocalStorage
    const localLogs = JSON.parse(localStorage.getItem('ws7_logs')) || [];

    // b) Кінцеве відправлення на сервер акумульованих даних (Вимога c)
    if (localLogs.length > 0) {
        sendToServer({ action: 'final_log', logs: localLogs });
    }

    // c) AJAX запит на отримання серверних логів (логіка в get_events.php)
    fetch('get_events.php')
        .then(response => response.json())
        .then(serverData => {
            // d) Відображення результатів (Вимога h)
            displayResults(localLogs, serverData.serverLogs || []);

            // Приховування 'work'
            work.style.display = 'none';
            originalContent.style.display = 'block';
            playButton.textContent = 'PLAY WS7';

            // Очищення LocalStorage після успішного відображення
            localStorage.removeItem('ws7_logs');

        })
        .catch(error => {
            console.error('Error fetching server logs:', error);
            // Якщо сервер недоступний, відобразити лише локальні логи
            displayResults(localLogs, []);

            work.style.display = 'none';
            originalContent.style.display = 'block';
            playButton.textContent = 'PLAY WS7';

            localStorage.removeItem('ws7_logs');

        });

});

/**
 * Формує таблицю результатів у block3.
 */
function displayResults(localLogs, serverLogs) {
    const container = document.getElementById('results-table-container');
    container.innerHTML = '<h3>Результати логування (WS7)</h3>';

    // Визначення максимальної довжини логів
    const maxLen = Math.max(localLogs.length, serverLogs.length);

    let tableHTML = '<table>';
    tableHTML += '<tr><th>LocalStorage (Локальний час)</th><th>Сервер (Серверний час)</th></tr>';

    for (let i = 0; i < maxLen; i++) {
        const local = localLogs[i] || {};
        const server = serverLogs[i] || {};

        // Форматування для порівняння
        const localData = local.id ? `(№${local.id}) ${local.message} <br> Time: ${local.localStorageTime}` : '';
        const serverData = server.id ? `(№${server.id}) ${server.message} <br> Time: ${server.serverTime}` : 'Немає даних';

        tableHTML += `<tr><td>${localData}</td><td>${serverData}</td></tr>`;
    }

    tableHTML += '</table>';
    container.innerHTML += tableHTML;
}

// =================================================================
// INITIALIZATION
// =================================================================

// Ініціалізація геометрії при завантаженні сторінки
window.onload = initializeGeometry;
window.onresize = initializeGeometry;