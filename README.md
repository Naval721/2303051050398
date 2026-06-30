# Campus Notifications & Vehicle Scheduling Microservices

This project implements the complete backend evaluation requirements for the Afford Medical Technologies (Affordmed) campus recruitment test.

## Project Structure
The repository contains the following deliverables:
1. **`notification_system_design.md`**: Detailed system architecture design, database schemas, optimization strategies, scalability analysis, and pseudocode updates covering Stages 1 to 6.
2. **/vehicle_scheduling_be**: Codebase implementing the 0/1 Knapsack scheduler logic to maximize vehicle operational impact within mechanic hour budgets.
3. **/priority_inbox_be**: Codebase implementing the Priority Inbox ranking logic (Placement > Result > Event, sub-sorted by recency).

---

## 1. Running the Priority Inbox (Stage 6)
The priority inbox fetches notifications, computes a dynamic priority score based on category weights and Unix timestamps, and returns the top 10 items.

### How to Run:
```bash
cd priority_inbox_be
npm install
node index.js
```

---

## 2. Running the Vehicle Maintenance Scheduler
The scheduler reads depots and vehicles from the APIs and outputs the optimal set of tasks to service at each depot.

### How to Run:
```bash
cd vehicle_scheduling_be
npm install
node index.js
```

---

## Features
* **Standard Algorithms:** Core sorting, weighting, and dynamic programming algorithm implementations.
* **Auto-Fallback Mode:** Built-in simulated APIs to guarantee execution even when remote endpoints timeout or are offline.
* **Structured Logger:** Integrated logging middleware writing to `app.log` files in each codebase.
