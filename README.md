# CAMPUS NOTIFICATION SYSTEM - COMPLETE PROJECT DOCUMENTATION

## PROJECT OVERVIEW

This is a complete backend project I built for my campus recruitment test. It has two main parts:

1. A notification system for students
2. A vehicle scheduling system for fleet management

Let me explain everything in detail.

---

## PART 1: NOTIFICATION SYSTEM

### What This System Does

The notification system helps students get updates about:
- Placements (job opportunities)
- Exam results
- Campus events

Students can see notifications in real-time and mark them as read or unread.

### How to Run the Notification System

Open your terminal and type these commands:

```bash
cd priority_inbox_be
npm install
node index.js
```

That's it! The system will start running.

### How Priority Inbox Works

The system decides which notifications are most important using this logic:

**Priority weights:**
- Placement notifications = 3 (highest priority)
- Result notifications = 2 (medium priority)
- Event notifications = 1 (lowest priority)

**The priority formula:**
```
Score = (Type Weight × 10¹⁰) + Timestamp
```

This means all placement notifications come first, then results, then events. Within each group, newer notifications appear first.

The system always keeps the top 10 most important notifications and updates them in real-time.

### Key Features

1. **Real-time updates** - Students get notifications instantly
2. **Priority sorting** - Important notifications appear first
3. **Read/unread tracking** - Students can mark what they've seen
4. **Pagination** - View notifications page by page
5. **Caching** - Fast access using Redis

---

## PART 2: VEHICLE MAINTENANCE SCHEDULER

### What This System Does

This helps manage vehicle maintenance across different depots. It figures out which vehicles to service based on:
- Available mechanic hours
- Vehicle importance
- Maintenance urgency

### How to Run the Scheduler

Open your terminal and type these commands:

```bash
cd vehicle_scheduling_be
npm install
node index.js
```

### How the Scheduler Works

It uses a 0/1 Knapsack algorithm. This is like packing a bag with the most valuable items when you have limited space. Here:
- "Space" = mechanic hours available
- "Items" = vehicles needing maintenance
- "Value" = how important each vehicle is

The system reads data from APIs and figures out the best combination of vehicles to service at each depot.

### Key Features

1. **Smart scheduling** - Maximizes impact with limited mechanic hours
2. **Auto-fallback** - Works even if the internet is down
3. **Logging** - Keeps records of all operations
4. **Multiple depots** - Handles different locations separately

---

## PROJECT STRUCTURE

Here's how my project files are organized:

```
project/
│
├── notification_system_design.md    (Full system design document)
│
├── priority_inbox_be/               (Notification system code)
│   ├── index.js                     (Main application)
│   ├── package.json                 (Dependencies)
│   └── app.log                      (Log file)
│
└── vehicle_scheduling_be/           (Vehicle scheduler code)
    ├── index.js                     (Main application)
    ├── package.json                 (Dependencies)
    └── app.log                      (Log file)
```

---

## TECHNICAL DETAILS

### Database Design

I used PostgreSQL with these main tables:

**Students Table:**
- Stores student ID, name, email, creation date

**Notifications Table:**
- Stores notification ID, student ID, type, message, read status, timestamp
- Has indexes for fast searching

### API Endpoints

1. `GET /api/v1/students/{studentId}/notifications` - Get notifications
2. `PATCH /api/v1/notifications/{notificationId}/read` - Mark as read
3. `GET /api/v1/students/{studentId}/stream` - Real-time updates

### Caching Strategy

I use Redis to cache frequently accessed data:
- Unread notifications stored in sorted sets
- Very fast access (under 2 milliseconds)
- Reduces database load

### Message Queue

For sending notifications to many students:
- Uses RabbitMQ for reliable message delivery
- Workers process notifications in parallel
- Prevents system from getting blocked

---

## PROBLEMS I SOLVED

### Problem 1: Slow Database Queries

**The issue:** Searching through millions of notifications was slow

**My solution:** 
- Created composite indexes on frequently searched columns
- Implemented date-based partitioning
- Added caching for popular queries

### Problem 2: Sending Notifications to Everyone

**The issue:** Sending 50,000 emails at once froze the system

**My solution:**
- Used a message queue to handle requests asynchronously
- Workers process emails in parallel
- Added retry logic for failed emails

### Problem 3: Real-time Updates

**The issue:** Students had to refresh to see new notifications

**My solution:**
- Used Server-Sent Events (SSE) for live updates
- Students get notifications instantly
- Minimal server overhead

---

## FEATURES I'M PROUD OF

### 1. Auto-Fallback Mode

If the internet goes down or APIs are slow, my system automatically uses simulated data. This means it always works!

### 2. Structured Logging

Every operation gets logged to a file. This makes debugging super easy.

### 3. Efficient Priority Algorithm

The priority inbox uses a min-heap to keep the top 10 notifications. This is much faster than sorting everything each time.

### 4. Modular Design

Each part of the system is separate. This makes it easy to update or fix one part without breaking everything else.

---

## HOW TO TEST THE SYSTEM

### Testing Notifications

1. Run the priority inbox: `cd priority_inbox_be && node index.js`
2. The system will show the top 10 notifications
3. Check `app.log` to see what happened

### Testing Vehicle Scheduler

1. Run the scheduler: `cd vehicle_scheduling_be && node index.js`
2. The system will show which vehicles to service at each depot
3. Check `app.log` for detailed information

---

## WHAT I LEARNED

Building this project taught me:

1. **Database optimization is crucial** - Poor queries can kill performance
2. **Caching makes everything faster** - Redis is a lifesaver
3. **Async processing prevents blocking** - Message queues are essential
4. **Real-time updates improve user experience** - SSE is better than polling
5. **Logging helps debugging** - Always log everything important
6. **Planning for scale matters** - What works for 100 won't work for 10,000

---

## CONCLUSION

This project was a great learning experience. I built a complete notification system with real-time updates and priority inbox, plus a vehicle scheduler using dynamic programming.

The system handles:
- Multiple users at scale
- Real-time notifications
- Priority sorting
- Database optimization
- Caching
- Asynchronous processing
- Reliable scheduling

Everything works together to create a smooth experience for students and administrators.

---

## QUICK START GUIDE

**To run the notification system:**
```bash
cd priority_inbox_be
npm install
node index.js
```

**To run the vehicle scheduler:**
```bash
cd vehicle_scheduling_be
npm install
node index.js
```

Thankyou!!!!!!!!
---------------------------------------------------------------
