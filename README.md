# Event Ingestion API

A scalable event ingestion API backend with workflow automation, built with Hono.js for Cloudflare Workers.

## Features

- **Event Ingestion**: Single and batch event ingestion with metadata enrichment
- **Workflow Automation**: Define workflows that trigger actions based on event types and conditions
- **Actions**: Email (via Resend) and Webhook actions with template variable support
- **Multi-tenancy**: Organization-level isolation with API key authentication
- **ETL Pipeline**: User agent parsing and metadata enrichment

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Create D1 Database

```bash
# Create the database
wrangler d1 create event-ingestion

# Update wrangler.toml with the database_id from the output
```

### 3. Run Migrations

```bash
# Local development
npm run db:migrate:local

# Production
npm run db:migrate
```

### 4. Start Development Server

```bash
npm run dev
```

### 5. Test the API

```bash
# Health check
curl http://localhost:8787/health

# Create an event (use demo API key)
curl -X POST http://localhost:8787/api/v1/events \
  -H "X-API-Key: demo-api-key-12345" \
  -H "Content-Type: application/json" \
  -d '{"eventType": "user.signup", "data": {"email": "test@example.com", "name": "John"}}'

# Create a workflow
curl -X POST http://localhost:8787/api/v1/workflows \
  -H "X-API-Key: demo-api-key-12345" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Welcome Email",
    "trigger": {
      "eventType": "user.signup"
    },
    "actions": [{
      "id": "send-welcome",
      "type": "email",
      "order": 0,
      "config": {
        "to": "{{data.email}}",
        "subject": "Welcome {{data.name}}!",
        "body": "Thanks for signing up!"
      }
    }]
  }'

# List workflows
curl http://localhost:8787/api/v1/workflows \
  -H "X-API-Key: demo-api-key-12345"
```

## API Endpoints

### Events

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/events` | Ingest single event |
| POST | `/api/v1/events/batch` | Ingest multiple events |
| GET | `/api/v1/events/:id` | Get event by ID |
| GET | `/api/v1/events` | Query events |

### Workflows

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/workflows` | Create workflow |
| GET | `/api/v1/workflows` | List all workflows |
| GET | `/api/v1/workflows/:id` | Get workflow by ID |
| PUT | `/api/v1/workflows/:id` | Update workflow |
| DELETE | `/api/v1/workflows/:id` | Delete workflow |
| PATCH | `/api/v1/workflows/:id/enable` | Enable workflow |
| PATCH | `/api/v1/workflows/:id/disable` | Disable workflow |
| GET | `/api/v1/workflows/:id/executions` | Get execution history |

## Workflow Configuration

### Trigger

```json
{
  "eventType": "user.signup",
  "conditions": [
    { "field": "data.plan", "operator": "eq", "value": "premium" }
  ]
}
```

**Operators**: `eq`, `ne`, `gt`, `lt`, `gte`, `lte`, `in`, `contains`, `exists`

### Actions

**Email Action:**
```json
{
  "id": "send-email",
  "type": "email",
  "order": 0,
  "config": {
    "to": "{{data.email}}",
    "subject": "Hello {{data.name}}!",
    "body": "<h1>Welcome!</h1>"
  }
}
```

**Webhook Action:**
```json
{
  "id": "notify-crm",
  "type": "webhook",
  "order": 1,
  "config": {
    "url": "https://api.example.com/webhook",
    "method": "POST",
    "body": {
      "userId": "{{data.userId}}",
      "email": "{{data.email}}"
    }
  }
}
```

## Deployment

```bash
# Deploy to Cloudflare
wrangler deploy
```

## Environment Variables

Set these in `wrangler.toml` or via Cloudflare dashboard:

- `RESEND_API_KEY` - Resend API key for sending emails (optional, mocked if not set)

## Project Structure

```
src/
├── index.ts              # Main entry point
├── api/
│   ├── middleware/       # Auth, validation
│   └── routes/           # API route handlers
├── db/
│   └── repositories/     # Database operations
├── etl/
│   └── pipeline.ts       # Event processing
├── queue/
│   └── consumer.ts       # Queue handler
├── workflow/
│   ├── matcher.ts        # Event-workflow matching
│   ├── executor.ts       # Action execution
│   └── actions/          # Email, webhook handlers
├── types/                # TypeScript interfaces
└── utils/                # Errors, templates
```
