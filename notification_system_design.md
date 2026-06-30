# CAMPUS NOTIFICATION SYSTEM DESIGN

## INTRODUCTION

Hey there! I'm a student working on building a notification system for my college campus. This system will help students get updates about placements, exam results, and events happening around campus. Let me walk you through how I'm building this step by step.

---

## Stage 1: HOW STUDENTS GET NOTIFICATIONS

### What My System Does

The system has three main features:

1. View all notifications page by page
2. Mark notifications as read or unread
3. Get new notifications instantly without refreshing the page

### The API Endpoints

API endpoints are like web addresses that do different things. Here are the ones I built:

#### Getting Notifications

Students use this to see their notifications:

```
GET /api/v1/students/{studentId}/notifications
```

They can add these filters:
- page=1 (which page to see)
- limit=20 (how many per page)
- isRead=true (show only read or unread)

Example response:
```json
{
  "total": 125,
  "page": 1,
  "limit": 20,
  "notifications": [
    {
      "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
      "type": "Result",
      "message": "mid-sem results are out",
      "timestamp": "2026-04-22T17:51:30Z",
      "isRead": false
    }
  ]
}
```

#### Marking as Read

When a student clicks a notification to mark it read:

```
PATCH /api/v1/notifications/{notificationId}/read
```

Request body:
```json
{
  "isRead": true
}
```

Response:
```json
{
  "notificationId": "d146095a-0d86-4a34-9e69-3900a14576bc",
  "isRead": true,
  "updatedAt": "2026-06-30T14:00:00Z"
}
```

#### Live Updates

This is the coolest part - students get notifications instantly:

```
GET /api/v1/students/{studentId}/stream
```

When a new notification arrives:
```
event: notification
data: {"id":"b283218f-ea5a-4b7c-93a9-1f2f240d64b0","type":"Placement","message":"CSX Corporation hiring","timestamp":"2026-04-22T17:51:18Z"}
```

---

## Stage 2: DATABASE DESIGN

I chose PostgreSQL as my database because it's reliable and handles relationships well.

### Database Tables

First, I created a type for different notification categories:

```sql
CREATE TYPE notification_category AS ENUM ('Event', 'Result', 'Placement');
```

Students table to store student info:

```sql
CREATE TABLE students (
    student_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
```

Notifications table to store all notifications:

```sql
CREATE TABLE notifications (
    notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    notification_type notification_category NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

Index for faster searching:

```sql
CREATE INDEX idx_student_unread_notifications 
ON notifications (student_id, is_read, created_at DESC);
```

### Common Queries

Getting unread notifications:

```sql
SELECT * FROM notifications 
WHERE student_id = :studentId AND is_read = FALSE
ORDER BY created_at DESC 
LIMIT :limit OFFSET :offset;
```

Marking as read:

```sql
UPDATE notifications 
SET is_read = TRUE 
WHERE notification_id = :notificationId;
```

### Problems and Solutions

**Problem 1:** Database gets too big

When we have millions of notifications, searching becomes slow. I solved this by splitting the table by date and archiving old data.

**Problem 2:** Sending to everyone at once

If we try to send to 50,000 students at the same time, the database gets locked. I solved this by sending in batches using a queue system.

---

## Stage 3: MAKING QUERIES FASTER

### The Slow Query Problem

This query was causing problems:

```sql
SELECT * FROM notifications WHERE studentID = 1042 AND isRead = false ORDER BY createdAt DESC;
```

**Why it was slow:** Without a good index, the database had to check every single notification. Like searching a library without using the catalog!

### The Fix

I created this index:

```sql
CREATE INDEX idx_notifications_lookup ON notifications(studentID, isRead, createdAt DESC);
```

Now the database can go directly to the right place. The search goes from checking everything (O(N)) to a quick index search (O(log N)).

### Important Warning About Indexes

Someone told me to create an index on every column. This is a BAD IDEA! When you have too many indexes:

- Adding notifications becomes slower
- The database takes up more space
- The index cache gets filled up

### Finding Placement Notifications

The placement office sometimes asks: "Which students got placement notifications in the last 7 days?"

```sql
SELECT DISTINCT student_id 
FROM notifications 
WHERE notification_type = 'Placement' 
  AND created_at >= NOW() - INTERVAL '7 days';
```

This finds all unique students who got placement notifications recently.

---

## Stage 4: CACHING FOR SPEED

### What is Caching?

Caching stores frequently used data in fast memory. I'm using Redis for this.

### My Caching Strategy

I store unread notifications in Redis sorted sets:
- Key: student ID
- Value: notification details
- Score: timestamp for ordering

### Comparing Approaches

**Redis Cache:**
- Good: Super fast, under 2 milliseconds
- Bad: Harder to keep data updated, costs extra memory

**Database Read Replicas:**
- Good: Easy to implement
- Bad: Might show old data if replication is slow

---

## Stage 5: SENDING NOTIFICATIONS TO EVERYONE

### The Old Way (Which Was Bad)

This code was causing problems:

```javascript
async function notify_all_broadcast(message) {
    const students = await db.query("SELECT student_id FROM students");
    for (const student of students) {
        await sendEmail(student.email, message);
    }
}
```

**What was wrong:**

1. **Blocking:** The system freezes while sending 50,000 emails
2. **Fails halfway:** If student #200 fails, everyone after that doesn't get notified
3. **No rate limiting:** Email services might block us for sending too many at once

### The New Way

I use a message queue like RabbitMQ:

```
HR Admin → API → Message Queue → Worker → Email Service
                              → Worker → Email Service
                              → Worker → Email Service
```

**How it works:**

1. Admin sends a broadcast
2. API puts it in a queue
3. Multiple workers pick up messages
4. Workers send emails without blocking each other

### The New Code

**Publisher (sends job to queue):**

```javascript
async function notify_all_broadcast(message) {
    const students = await db.query("SELECT student_id FROM students");
    const jobPayload = {
        students: students.map(s => s.student_id),
        message: message
    };
    await messageQueue.publish("broadcast_notifications", jobPayload);
    return { status: "Broadcast queued successfully" };
}
```

**Worker (processes the job):**

```javascript
async function process_notification_job(job) {
    for (const student_id of job.students) {
        try {
            await messageQueue.publish("send_notification", {
                student_id: student_id,
                message: job.message
            });
        } catch (err) {
            logError(`Failed to queue notification for student ${student_id}`, err);
        }
    }
}
```

---

## Stage 6: PRIORITY INBOX

### How Priority Works

Different notification types have different weights:

- Placement = 3 (most important)
- Result = 2
- Event = 1 (least important)

### The Priority Formula

```
Score = (Type Weight × 10¹⁰) + Timestamp
```

This means:
1. All placement notifications come first
2. Then all result notifications
3. Then all event notifications
4. Within each type, newer ones come first

### Keeping the Top 10

As new notifications come in, I keep track of the top 10 most important ones. Instead of sorting everything each time, I use:

1. **Min-Heap** - keeps the smallest item at the top
2. **Size = 10** - only care about top 10

**The algorithm:**

1. First 10 notifications go into the heap
2. For every new notification:
   - Calculate its priority score
   - If it's higher than the lowest item in the heap, replace it
   - Otherwise, ignore it

**Why it's efficient:**
- Time: O(log 10) per notification
- Space: O(10) - we only store 10 items

---

## CONCLUSION

Building this notification system taught me a lot about:

- Database design and optimization
- Real-time updates
- Scaling for many users
- Caching strategies
- Message queues
- Data structures for efficiency

The biggest lesson I learned is that what works for 100 students won't work for 10,000 students. You have to think about scale from the very beginning!
