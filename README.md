# FlowForge

**Design, automate, and track workflows with precision.**

FlowForge is a powerful workflow automation platform that enables teams to create, execute, and monitor complex business workflows with ease.

## Features

- **Workflow Management**: Create and manage workflows with visual step configuration
- **Step Types**: Support for tasks, approvals, and notifications
- **Rule Engine**: Dynamic routing based on configurable conditions
- **Execution Engine**: Run workflows with real-time status tracking
- **Approval Workflows**: Pause and wait for approvals at any step
- **Retry & Cancel**: Handle failures gracefully with retry mechanisms
- **Audit Logs**: Complete history of all executions and changes
- **Versioning**: Track workflow changes over time

## Architecture

```
workflow-engine/
├── backend/          # Express.js API server
├── frontend/        # Next.js 14 application
└── docker-compose.yml
```

## Tech Stack

### Backend
- Node.js + Express
- TypeScript
- PostgreSQL + Prisma ORM
- JWT Authentication
- Winston Logger

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- React Hook Form + Zod
- TanStack Query

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Docker (optional)

### Local Development

1. **Clone and navigate to the project:**
   ```bash
   cd workflow-engine
   ```

2. **Set up the database:**
   ```bash
   # Using Docker
   docker-compose up -d postgres
   
   # Or use local PostgreSQL and update .env
   ```

3. **Install dependencies:**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

4. **Configure environment:**
   ```bash
   # Backend
   cp backend/.env.example backend/.env
   
   # Frontend  
   cp frontend/.env.example frontend/.env
   ```

5. **Run database migrations:**
   ```bash
   cd backend
   npm run prisma:migrate
   npm run prisma:seed
   ```

6. **Start development servers:**
   ```bash
   # Backend (terminal 1)
   cd backend
   npm run dev
   
   # Frontend (terminal 2)
   cd frontend
   npm run dev
   ```

7. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001

## Demo Credentials

| Role  | Email                | Password    |
|-------|----------------------|-------------|
| Admin | admin@flowforge.com  | Admin@123   |
| User  | user@flowforge.com   | User@123    |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Workflows
- `POST /api/workflows` - Create workflow
- `GET /api/workflows` - List workflows
- `GET /api/workflows/:id` - Get workflow details
- `PUT /api/workflows/:id` - Update workflow
- `DELETE /api/workflows/:id` - Delete workflow

### Steps
- `POST /api/workflows/:workflow_id/steps` - Add step
- `GET /api/workflows/:workflow_id/steps` - List steps
- `PUT /api/steps/:id` - Update step
- `DELETE /api/steps/:id` - Delete step

### Rules
- `POST /api/steps/:step_id/rules` - Add rule
- `GET /api/steps/:step_id/rules` - List rules
- `PUT /api/rules/:id` - Update rule
- `DELETE /api/rules/:id` - Delete rule

### Executions
- `POST /api/workflows/:workflow_id/execute` - Execute workflow
- `GET /api/executions` - List executions
- `GET /api/executions/:id` - Get execution details
- `POST /api/executions/:id/cancel` - Cancel execution
- `POST /api/executions/:id/retry` - Retry execution
- `POST /api/executions/:id/approve` - Approve step
- `POST /api/executions/:id/reject` - Reject step

### Audit
- `GET /api/audit` - Get audit logs

## Documentation

For detailed documentation, see:
- [Backend README](./backend/README.md)
- [Frontend README](./frontend/README.md)

## License

MIT
