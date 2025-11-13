**BUILD WITH**

Node.js (ES Modules)

Commander.js – for CLI commands

Express.js – for the web dashboard

Chart.js – for live charts

Chalk.js – for colored console output

UUID – for unique job IDs


**PROJECT STRUCTURE**
flam/
├── package.json
├── config.json
├── jobs.json
├── dlq.json
├── logs/
│   └── job-<id>.log
├── public/
│   └── index.html         # Dashboard UI
└── src/
    ├── index.js            # CLI entry point
    ├── config.js         # Config management
    ├── jobs.js        # Job persistence
    ├── jobCache.js        # Job Caching for faster loading
    ├── manager.js     # Core job logic
    ├── worker.js         # Worker execution
    ├── metric.js        # Metrics tracking
    ├── logging.js         # Output logging
    ├── dashboard.js      # Express.js web dashboard
    └── util.js  

**Getting Started**

1. Clone the project
git clone https://github.com/<your-username>/flam.git
cd flam

2. Install dependencies
npm install

3. Make the CLI executable
chmod +x src/index.js

4. Link it globally
npm link