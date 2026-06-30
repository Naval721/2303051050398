const axios = require('axios');
const fs = require('fs');
const path = require('path');

const logFilePath = path.join(__dirname, 'app.log');
function logMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const logLine = JSON.stringify({ timestamp, level, message, ...meta }) + '\n';
    fs.appendFileSync(logFilePath, logLine);
}

const MOCK_DEPOTS = [
    { "ID": 1, "MechanicHours": 20 },
    { "ID": 2, "MechanicHours": 35 }
];

const MOCK_VEHICLES = [
    { "TaskID": "v1", "Duration": 6, "Impact": 10 },
    { "TaskID": "v2", "Duration": 5, "Impact": 9 },
    { "TaskID": "v3", "Duration": 5, "Impact": 5 },
    { "TaskID": "v4", "Duration": 2, "Impact": 5 },
    { "TaskID": "v5", "Duration": 7, "Impact": 10 }
];

function solveKnapsack(capacity, items) {
    const n = items.length;
    const dp = Array(n + 1).fill(null).map(() => Array(capacity + 1).fill(0));

    for (let i = 1; i <= n; i++) {
        const item = items[i - 1];
        const wt = item.Duration;
        const val = item.Impact;
        for (let w = 0; w <= capacity; w++) {
            if (wt <= w) {
                dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - wt] + val);
            } else {
                dp[i][w] = dp[i - 1][w];
            }
        }
    }

    let w = capacity;
    const selected = [];
    for (let i = n; i > 0; i--) {
        if (dp[i][w] !== dp[i - 1][w]) {
            selected.push(items[i - 1]);
            w -= items[i - 1].Duration;
        }
    }

    return {
        totalImpact: dp[n][capacity],
        timeSpent: capacity - w,
        vehicles: selected
    };
}

async function startScheduler() {
    logMessage('INFO', 'Starting Vehicle Maintenance Scheduler');
    let depots = [];
    let vehicles = [];

     try {
        const response = await axios.get('http://4.224.186.213/evaluation-service/depots', { timeout: 800 });
        depots = response.data.depots || [];
        logMessage('INFO', 'Fetched depots successfully from API', { count: depots.length });
    } catch (err) {
        logMessage('WARN', 'Failed to fetch depots from remote server. Using local mocks.', { error: err.message });
        depots = MOCK_DEPOTS;
    }

    try {
        const response = await axios.get('http://4.224.186.213/evaluation-service/vehicles', { timeout: 800 });
        vehicles = response.data.vehicles || [];
        logMessage('INFO', 'Fetched vehicles successfully from API', { count: vehicles.length });
    } catch (err) {
        logMessage('WARN', 'Failed to fetch vehicles from remote server. Using local mocks.', { error: err.message });
        vehicles = MOCK_VEHICLES;
    }

    console.log("\n==================== VEHICLE SCHEDULE PLANS ====================");

    for (const depot of depots) {
        const plan = solveKnapsack(depot.MechanicHours, vehicles);
        console.log(`\nDepot ID: ${depot.ID}`);
        console.log(`Available Mechanic Hours: ${depot.MechanicHours} hrs`);
        console.log(`Allocated Time: ${plan.timeSpent} hrs`);
        console.log(`Maximized Operational Impact: ${plan.totalImpact}`);
        console.log("Selected Tasks:");
        console.table(plan.vehicles.map(v => ({
            "TaskID": v.TaskID,
            "Duration (hrs)": v.Duration,
            "Operational Impact": v.Impact
        })));
        logMessage('INFO', `Solved schedule for Depot ${depot.ID}`, {
            depotId: depot.ID,
            totalImpact: plan.totalImpact,
            timeSpent: plan.timeSpent
        });
    }
    console.log("\n================================================================");
}

startScheduler();
