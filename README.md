# Scrape Flow

Scrape Flow is a comprehensive web scraping and automation platform that allows users to create, schedule, and manage web scraping workflows with an intuitive visual interface. This application provides a powerful yet user-friendly way to extract data from websites, process it, and deliver it through various channels.

## Table of Contents
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Architecture](#architecture)
- [Workflow System](#workflow-system)
- [Scheduled Workflows](#scheduled-workflows)
- [Security](#security)
- [Environment Variables](#environment-variables)
- [Screenshots](#screenshots)
- [Deployment](#deployment)

## Features

### Core Features
- **Visual Workflow Editor**: Create web scraping workflows with an intuitive drag-and-drop interface
- **Task Library**: Extensive library of pre-built tasks for web scraping operations
- **Scheduled Runs**: Schedule workflows to run at specific intervals using cron expressions or simple time intervals
- **Execution History**: View detailed execution logs and history for each workflow
- **Credit System**: Built-in credit management system for controlling resource usage
- **Data Extraction**: Extract text, HTML, and structured data from web pages
- **AI Integration**: Extract and process data using AI capabilities (OpenAI)

### Task Types
- Browser automation (launch browser, navigate URLs)
- Element interaction (click, fill forms, wait for elements)
- Data extraction (text extraction, page to HTML conversion)
- Data processing (JSON manipulation)
- Data delivery (webhook delivery)
- AI-powered extraction and analysis

### Advanced Features
- **Secure Credential Management**: Store and manage encrypted API keys and credentials
- **Billing System**: Built-in credit purchasing system integrated with Stripe
- **Analytics Dashboard**: Track usage, credits, and successful/failed executions
- **Workflow Duplication**: Clone and modify existing workflows
- **Webhook Integration**: Deliver extracted data to external systems via webhooks

## Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **UI Components**: Shadcn UI (built on Radix UI)
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query (React Query)
- **Forms**: React Hook Form with Zod validation
- **Data Visualization**: Recharts
- **Flow Editor**: XYFlow (React Flow)

### Backend
- **API**: Next.js Server Actions and API Routes
- **Database ORM**: Prisma
- **Authentication**: Clerk
- **Payments**: Stripe
- **Scheduling**: Custom cron scheduler
- **Web Scraping**: Puppeteer/Chromium
- **AI Integration**: OpenAI

### Database
- **Primary Database**: PostgreSQL
- **Schema Management**: Prisma Migrations

### Infrastructure
- **Hosting**: Vercel
- **Cron Jobs**: Vercel Cron


## Live Demo

Experience Scrape Flow in action at our [Live Demo](https://scrape-flow-demo.vercel.app)

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL database
- Clerk account (for authentication)
- Stripe account (for payments)
- OpenAI API key (for AI features)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/your-username/scrape-flow.git
cd scrape-flow
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory and add the necessary environment variables

4. Run database migrations:
```bash
npx prisma migrate dev
```

5. Start the development server:
```bash
npm run dev
```

## Scheduled Workflows

The application supports scheduled workflow execution using both simple time intervals and cron expressions. This feature works seamlessly in both local development and production environments, with a hybrid approach that overcomes Vercel's free tier cron job limitations.

### Schedule Types

1. **Simple Intervals**: Users can set workflows to run at specific intervals like:
   - Every X seconds (e.g., `30s` = 30 seconds)
   - Every X minutes (e.g., `5m` = 5 minutes)
   - Every X hours (e.g., `2h` = 2 hours)
   - Every X days (e.g., `1d` = daily)

2. **Cron Expressions**: For more advanced scheduling needs, users can define standard cron expressions.
   - Example: `*/5 * * * *` (every 5 minutes)
   - Example: `0 */2 * * *` (every 2 hours)
   - Example: `0 9 * * 1-5` (weekdays at 9am)

### Hybrid Scheduling System

To overcome Vercel's free tier limitation (one cron job per day), the application uses a dual approach:

1. **Vercel Cron Job**: 
   - Configured in `vercel.json` to run once daily
   - Acts as a failsafe to ensure workflows are checked at least once per day

2. **Browser-Based Local Cron Runner**:
   - Implemented as a client-side component that runs in users' browsers
   - Polls the `/api/workflows/cron` endpoint at regular intervals (default: every minute)
   - Works in both development and production environments
   - Configurable via environment variables

### Configuration Options

- `NEXT_PUBLIC_ENABLE_LOCAL_CRON`: Set to "true" to enable browser-based polling in production
- `NEXT_PUBLIC_LOCAL_CRON_FREQUENCY`: Set the polling frequency in milliseconds (default: 60000ms/1min)

### Resilience Features

- **Exponential Backoff**: Automatically increases delay between retries if the cron endpoint experiences errors
- **Cache Prevention**: Uses timestamps and cache headers to ensure fresh checks
- **Error Handling**: Maintains operation even during temporary failures
- **Efficient Resource Usage**: Only runs when browser tab is open, minimizing unnecessary API calls

### How It Works

1. Users set a schedule through the workflow interface
2. Schedule expression and next run time are stored in the database
3. The cron service (both Vercel and browser-based) regularly checks for due workflows
4. When a workflow executes, its next run time is automatically calculated and updated
5. Scheduled executions continue reliably regardless of Vercel's cron limitations

## Security

### Authentication
- Secure user authentication via Clerk
- Protected API routes and server actions
- Middleware protection for authenticated routes

### Encryption
- Sensitive credentials are encrypted using AES-256-CBC
- Secure API communication with timing-safe comparison for API tokens
- Environment variables for storing secrets

### Database Security
- Parameterized queries via Prisma to prevent SQL injection
- User-based data isolation

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string
- `API_SECRET`: Used for authentication between the cron endpoint and the workflow execution endpoint
- `ENCRYPTION_SECRET`: 32-character hex key for encrypting credentials
- `NEXT_PUBLIC_ENABLE_LOCAL_CRON`: Set to "true" to enable local cron runner in any environment
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk public key
- `CLERK_SECRET_KEY`: Clerk secret key
- `STRIPE_SECRET_KEY`: Stripe API key
- `STRIPE_WEBHOOK_SECRET`: Secret for verifying Stripe webhook calls
- `OPENAI_API_KEY`: OpenAI API key for AI-powered extraction



## Screenshots

### Login & Signup page
![SignIn](https://github.com/user-attachments/assets/a9d2e420-fc16-4756-9f29-23f24a5dcce6)

### Home Page
![HomePage-1](https://github.com/user-attachments/assets/3c769bcb-d283-46a7-ba44-1b1d1b53a5c8)

### Home Page With Chart
![HomePage-2](https://github.com/user-attachments/assets/f4806685-eefe-4ab6-a67c-5a99691ca724)

### Workflow Page
![WorkFlow](https://github.com/user-attachments/assets/dbc7c21c-613e-4c16-8261-8db3c420aaea)

### Workflow Page With Action
![WorkFlowAction](https://github.com/user-attachments/assets/7ffef8ec-b8be-4869-a950-6900b809410d)

### Workflow Creation
![WorkFlowCreationForm](https://github.com/user-attachments/assets/d8606910-f684-4241-b39c-c65a0daf1780)

### Workflow Scheduler Configuration
![WorkFlowCronJob](https://github.com/user-attachments/assets/d1ed026a-6ab3-46ff-8ff9-b69c85583c0f)

### Workflow Editor
![WorkFlowCreation-1](https://github.com/user-attachments/assets/e08c0d60-aa45-4d3d-9b28-d6a629128fa2)

### Workflow Editor Validation 
![WorkFlowCreation-2](https://github.com/user-attachments/assets/466dff29-5396-4161-87aa-5d613f778d82)

### Execution Monitor
![WorkFlowSucess](https://github.com/user-attachments/assets/b206a159-37c7-4b48-98d7-9e324204f1eb)

### All Workflow
![AllWorkFlow](https://github.com/user-attachments/assets/d97f75bb-d4cf-48a9-a235-ee7d706a90ba)

### Billing Page
![Billing-1](https://github.com/user-attachments/assets/91b206ec-95f2-42b7-819a-1980ad55a920)

### Billing Chart
![Billing-2](https://github.com/user-attachments/assets/4dd52d31-efd7-4228-a085-6b53827d9bdf)

### Transaction History
![Billing-3](https://github.com/user-attachments/assets/e752b5b3-84de-46c0-892c-53e1465d2d0e)


## Deployment

### Vercel Deployment
1. Connect your GitHub repository to Vercel
2. Configure the environment variables
3. Deploy the application
4. Configure Vercel Cron for scheduled workflows in `vercel.json`

<!-- Development Commands -->
<!--npx prisma migrate dev  -->
<!-- npx prisma studio -->
<!-- npm run queries -->