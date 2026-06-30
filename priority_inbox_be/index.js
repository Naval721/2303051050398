const axios = require('axios');
const fs = require('fs');
const path = require('path');

const logFilePath = path.join(__dirname, 'app.log');
function logMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const logLine = JSON.stringify({ timestamp, level, message, ...meta }) + '\n';
    fs.appendFileSync(logFilePath, logLine);
}

const TYPE_WEIGHTS = {
    'Placement': 3,
    'Result': 2,
    'Event': 1
};

const MOCK_NOTIFICATIONS = [
    { "ID": "1", "Type": "Result", "Message": "mid-sem results out", "Timestamp": "2026-04-22 17:51:30" },
    { "ID": "2", "Type": "Placement", "Message": "CSX Corporation hiring", "Timestamp": "2026-04-22 17:51:18" },
    { "ID": "3", "Type": "Event", "Message": "farewell registration", "Timestamp": "2026-04-22 17:51:06" },
    { "ID": "4", "Type": "Result", "Message": "final exam marks", "Timestamp": "2026-04-22 17:50:54" },
    { "ID": "5", "Type": "Placement", "Message": "AMD Corporation hiring", "Timestamp": "2026-04-22 17:52:10" }
];

function calculatePriorityScore(notification) {
    const weight = TYPE_WEIGHTS[notification.Type] || 0;
    const timeScore = new Date(notification.Timestamp).getTime() / 1000;
    return (weight * 10000000) + timeScore;
}

async function getPriorityInbox() {
    logMessage('INFO', 'Starting Priority Inbox fetch process');
    let notifications = [];

    try {
        const response = await axios.get('http://4.224.186.213/evaluation-service/notifications', { timeout: 800 });
        notifications = response.data.notifications || [];
        logMessage('INFO', 'Successfully fetched notifications from remote API', { count: notifications.length });
    } catch (err) {
        logMessage('WARN', 'Failed to fetch from remote server. Using local cache.', { error: err.message });
        notifications = MOCK_NOTIFICATIONS;
    }

    const scoredNotifications = notifications.map(notif => {
        const score = calculatePriorityScore(notif);
        return {
            ...notif,
            priorityScore: score
        };
    });

    scoredNotifications.sort((a, b) => b.priorityScore - a.priorityScore);

    const top10 = scoredNotifications.slice(0, 10);

    logMessage('INFO', 'Priority sorting completed', { topCount: top10.length });

    console.log("\n================== PRIORITY INBOX (TOP 10) ================");
    console.table(top10.map((n, i) => ({
        "Rank": i + 1,
        "Type": n.Type,
        "Message": n.Message,
        "Timestamp": n.Timestamp,
        "Score": n.priorityScore
    })));
    console.log("===================\n");
}

getPriorityInbox();
