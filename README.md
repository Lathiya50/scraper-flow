# ScraperFlow

Build web scraping workflows by connecting tasks on a canvas, then run them on demand or on a schedule.

[Live demo](https://scraper-flow.vercel.app)

![ScraperFlow workflow editor](docs/screenshots/editor.png)

## Features

- Visual editor: drag tasks onto a canvas and connect their inputs and outputs.
- Live run status in the editor: each node shows whether it is running, done or failed.
- Scheduling with simple intervals (`5m`, `1h`, `1d`) or cron expressions.
- Credentials (API keys, SMTP settings) stored encrypted with AES-256.
- Credit-based usage, with credit packs sold through Stripe.
- Run history with per-task logs, inputs, outputs and credits used.
- AI extraction with your own OpenAI key.
- Light and dark themes.

## Screenshots

<table>
  <tr>
    <td><img src="docs/screenshots/home.png" width="100%"><br>Home</td>
    <td><img src="docs/screenshots/workflows.png" width="100%"><br>Workflows</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/create-workflow.png" width="100%"><br>Create workflow</td>
    <td><img src="docs/screenshots/editor.png" width="100%"><br>Editor</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/editor-run.png" width="100%"><br>Live run in the editor</td>
    <td><img src="docs/screenshots/schedule.png" width="100%"><br>Schedule</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/run-details.png" width="100%"><br>Run details</td>
    <td><img src="docs/screenshots/credentials.png" width="100%"><br>Credentials</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/billing.png" width="100%"><br>Billing</td>
    <td><img src="docs/screenshots/workflows-light.png" width="100%"><br>Light theme</td>
  </tr>
</table>

## Tasks

Each task costs credits when it runs. A workflow's cost is the sum of its tasks.

| Group | Task | What it does | Credits |
| --- | --- | --- | --- |
| Start | Launch browser | Opens a browser at a URL (every workflow starts here) | 5 |
| User interactions | Navigate URL | Goes to another URL in the same page | 2 |
| | Fill input | Types a value into an input field | 1 |
| | Click element | Clicks an element by CSS selector | 1 |
| | Scroll element | Scrolls to an element | 1 |
| Data extraction | Get HTML from page | Returns the page HTML | 2 |
| | Extract text from element | Reads the text of an element by CSS selector | 2 |
| | Extract data with AI | Extracts structured data with OpenAI from a prompt | 4 |
| | Extract table data | Turns an HTML table into JSON rows | 3 |
| | Take screenshot | Captures the page or viewport as an image | 3 |
| Data storage | Read property from JSON | Reads one property from a JSON value | 1 |
| | Add property to JSON | Adds a property to a JSON value | 1 |
| | Download file | Downloads a file from a URL | 4 |
| Timing controls | Wait for element | Waits until an element is visible or hidden | 1 |
| | Wait delay | Pauses for a set time | 1 |
| Result delivery | Deliver via webhook | Sends data to a URL with an HTTP request | 1 |
| Advanced operations | Conditional logic | Compares values and branches on the result | 2 |
| | Data transform | Converts or reshapes data | 2 |
| | Loop | Repeats over a list of items | 2 |
| | Filter data | Keeps only the items that match a condition | 3 |
| Communication | Send email | Sends an email through your SMTP credential | 3 |

## Tech stack

Next.js 14 (App Router), TypeScript, Prisma with PostgreSQL, Clerk (auth), Stripe (billing), Puppeteer, OpenAI, React Flow, TanStack Query, Tailwind CSS with shadcn/ui.

## Getting started

Prerequisites:

- Node.js 18 or newer
- PostgreSQL
- A [Clerk](https://dashboard.clerk.com) account and a [Stripe](https://dashboard.stripe.com) account (Stripe is optional for local development)
- Google Chrome installed (used by Puppeteer for local runs)

1. Clone the repository and install dependencies.

   ```bash
   git clone https://github.com/Lathiya50/scraper-flow.git
   cd scraper-flow
   npm install
   ```

2. Create your environment file and fill in the values (see [Environment variables](#environment-variables)).

   ```bash
   cp .env.example .env
   ```

   `API_SECRET` and `ENCRYPTION_SECRET` each need their own random value of 64 characters, using only 0-9 and a-f. A password generator can make them.

3. Check the environment. This also runs automatically before `npm run dev` and `npm run build`.

   ```bash
   npm run check-env
   ```

4. Create the database tables and generate the Prisma client.

   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

   Against a production database, use `npx prisma migrate deploy` instead of `migrate dev`.

5. Start the app at http://localhost:3000.

   ```bash
   npm run dev
   ```

6. To test credit purchases locally, forward Stripe webhooks with the [Stripe CLI](https://stripe.com/docs/stripe-cli) and put the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET`.

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

## Environment variables

All names are listed in `.env.example`.

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXT_PUBLIC_APP_URL` | Yes | Public base URL of the app, e.g. `http://localhost:3000` |
| `API_SECRET` | Yes | Secret for the cron and workflow execute API routes. Use a long random value |
| `ENCRYPTION_SECRET` | Yes | Used to encrypt credentials. A random value of 64 characters, using only 0-9 and a-f |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key |
| `NEXT_PUBLIC_CLERK_PROXY_URL` | No | Only for Clerk live keys on a `*.vercel.app` address: your public URL followed by `/__clerk`. Set the same address as the proxy URL in Clerk |
| `STRIPE_SECRET_KEY` | Production | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Production | Stripe webhook signing secret (`whsec_...`) |
| `STRIPE_SMALL_PACK_PRICE_ID` | Production | Stripe price ID of the small credit pack |
| `STRIPE_MEDIUM_PACK_PRICE_ID` | Production | Stripe price ID of the medium credit pack |
| `STRIPE_LARGE_PACK_PRICE_ID` | Production | Stripe price ID of the large credit pack |

## Scheduling

A published workflow can run on a schedule:

- Interval: a number and a unit, e.g. `5m`, `1h`, `1d`. The minimum is 1 minute. Runs stay on a fixed grid from the previous run, so they do not drift; missed slots are skipped, not run in a burst.
- Cron: a standard 5-field expression, evaluated in UTC (e.g. `0 9 * * *` is 09:00 UTC). Seconds fields are not supported.

Due workflows are started by `GET /api/workflows/cron`. Something has to call it:

- Local development: with `npm run dev`, the app polls it from the browser every 30 seconds while a signed-in tab is open.
- Production: set up an external cron (cron-job.org, GitHub Actions, a server crontab) to call it every minute with your `API_SECRET`:

  ```bash
  curl -H "Authorization: Bearer your-api-secret" https://your-app.example.com/api/workflows/cron
  ```

## Deployment

1. Deploy to Vercel (or any Node host) and add the environment variables from the table above, with `NEXT_PUBLIC_APP_URL` set to your public URL.
2. Run `npx prisma migrate deploy` against the production database.
3. Add a Stripe webhook endpoint pointing to `https://your-app.example.com/api/webhooks/stripe`.
4. Set up the external cron described in [Scheduling](#scheduling).

## License

MIT
