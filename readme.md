**FLAM is a simple but powerful background job system you can control from the command line or a web dashboard.**

It helps you run commands in the background, retry them if they fail, schedule them for later, and even monitor everything in real time — all using Node.js.

Imagine you have a bunch of tasks your app needs to run — like sending emails, processing files, or generating reports.
Instead of blocking your app, you can queue those tasks and let workers handle them in the background.


**WORKING DEMO**
https://drive.google.com/drive/folders/1Zcxv4O7m2dLUoCPDDrsv3ZMRggO5aCFX?usp=sharing

**That’s what FLAM does for you.**
It’s like having your own mini version of Celery (Python) or BullMQ (Node) — built from scratch in JavaScript.

Main Features

Command-line control: Add jobs, start workers, view status, and manage failed jobs right from your terminal.

Automatic retries: If a job fails, QueueCTL retries it automatically with exponential backoff.

Dead Letter Queue (DLQ): Jobs that fail too many times are moved to a special queue for review or retry.

Scheduling: You can tell a job to run at a specific future time.

Timeouts: Jobs that hang too long are automatically stopped.

Metrics: See how many jobs succeeded, failed, and the average runtime.

Logs: Every job gets its own log file so you can check its output later.

Dashboard: A built-in Express + Chart.js dashboard to watch your system in real time.

Configurable: Easily tweak retry limits, timeouts, and other settings via config or CLI.



    