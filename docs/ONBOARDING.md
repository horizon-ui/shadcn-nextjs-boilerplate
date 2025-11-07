# Developer Onboarding Guide

Welcome to the team! This guide will help you get set up and productive quickly.

## Prerequisites

- **Node.js**: Version 20+ ([Download](https://nodejs.org/))
- **npm**: Comes with Node.js
- **Git**: For version control
- **VS Code** (recommended): With extensions listed below

## Initial Setup

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/shadcn-nextjs-boilerplate.git
cd shadcn-nextjs-boilerplate
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

```bash
# Copy example environment file
cp .env.local.example .env.local

# Edit .env.local with your credentials
# Get API keys from the team lead or documentation
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Development Workflow

### Daily Workflow

1. **Pull latest changes**
   ```bash
   git pull origin main
   ```

2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Make changes and test**
   ```bash
   npm run dev        # Development server
   npm run test       # Run tests
   npm run lint       # Check code quality
   npm run type-check # TypeScript checks
   ```

4. **Commit changes**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   ```

5. **Push and create PR**
   ```bash
   git push -u origin feature/your-feature-name
   ```

### Commit Message Convention

We use conventional commits:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

**Examples:**
```
feat: add user authentication
fix: resolve login redirect issue
docs: update API documentation
```

## Project Structure

```
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   └── layout.tsx         # Root layout
├── components/
│   ├── ui/                # Base UI components (shadcn)
│   ├── features/          # Feature-specific components
│   └── layout/            # Layout components
├── lib/                   # Utilities and helpers
│   ├── errors.ts         # Error handling
│   ├── logger.ts         # Logging utilities
│   └── rbac.ts           # Role-based access control
├── services/              # Business logic layer
├── data/
│   ├── server/           # Server actions
│   └── client/           # React Query hooks
├── types/                # TypeScript types
├── tests/                # Test files
├── docs/                 # Documentation
└── public/               # Static assets
```

## Key Concepts

### Architecture Patterns

1. **Three-Layer Architecture**
   - **Handler** (data/server/*.actions.ts) - Input validation, context creation
   - **Service** (services/*.service.ts) - Business logic, RBAC
   - **Repository** (lib/repository/*.repository.ts) - Database queries

2. **Result<T> Pattern**
   ```typescript
   // Instead of throwing errors
   return ok(user);
   // or
   return err(new NotFoundError('User not found'));
   ```

3. **Branded Types**
   ```typescript
   const userId: UserId = createUserId('123');
   const email: Email = createEmail('user@example.com');
   ```

### Code Quality Standards

- **TypeScript Strict Mode**: Enabled
- **ESLint**: Run `npm run lint` before committing
- **Prettier**: Run `npm run format` to auto-format
- **Tests**: Write tests for new features

## Available Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Code Quality
npm run lint             # Run ESLint
npm run lint:fix         # Fix ESLint issues
npm run type-check       # TypeScript check
npm run format           # Format code with Prettier
npm run format:check     # Check formatting

# Testing
npm run test             # Run tests in watch mode
npm run test:ui          # Run tests with UI
npm run test:run         # Run tests once
npm run test:coverage    # Run tests with coverage

# Analysis
npm run analyze          # Analyze bundle size
```

## Recommended VS Code Extensions

Install these extensions for the best development experience:

1. **ESLint** (`dbaeumer.vscode-eslint`)
2. **Prettier** (`esbenp.prettier-vscode`)
3. **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)
4. **TypeScript Error Translator** (`mattpocock.ts-error-translator`)
5. **GitLens** (`eamodio.gitlens`)
6. **Error Lens** (`usernamehw.errorlens`)

### VS Code Settings

Add to `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

## Testing

### Writing Tests

Tests are located in the `tests/` directory:

```typescript
import { describe, it, expect } from 'vitest';

describe('MyComponent', () => {
  it('should render correctly', () => {
    // Test code
  });
});
```

### Running Tests

```bash
npm run test           # Watch mode
npm run test:ui        # Interactive UI
npm run test:coverage  # With coverage report
```

## Debugging

### VS Code Debugger

Add to `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js: debug server-side",
      "type": "node-terminal",
      "request": "launch",
      "command": "npm run dev"
    },
    {
      "name": "Next.js: debug client-side",
      "type": "chrome",
      "request": "launch",
      "url": "http://localhost:3000"
    }
  ]
}
```

### Browser DevTools

- React DevTools
- Network tab for API calls
- Console for logs

## Common Tasks

### Adding a New Page

1. Create file in `app/` directory:
   ```typescript
   // app/my-page/page.tsx
   export default function MyPage() {
     return <div>My Page</div>;
   }
   ```

### Adding a New API Route

1. Create file in `app/api/`:
   ```typescript
   // app/api/my-route/route.ts
   export async function GET() {
     return Response.json({ message: 'Hello' });
   }
   ```

### Adding a New Component

1. Create in appropriate directory:
   ```typescript
   // components/ui/my-component.tsx
   export function MyComponent() {
     return <div>Component</div>;
   }
   ```

### Adding a New Service

1. Create in `services/`:
   ```typescript
   // services/my.service.ts
   export class MyService {
     async doSomething() {
       // Business logic
     }
   }
   ```

## Getting Help

- **Documentation**: Check the `docs/` directory
- **Architecture**: Read `ARCHITECTURE.md`
- **Deployment**: See `docs/DEPLOYMENT.md`
- **Team Chat**: [Link to your team chat]
- **Issue Tracker**: [Link to issue tracker]

## Useful Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/)

## Next Steps

1. **Read the Architecture**: Familiarize yourself with `ARCHITECTURE.md`
2. **Pick a Starter Issue**: Look for issues tagged `good-first-issue`
3. **Pair Programming**: Schedule time with a senior developer
4. **Ask Questions**: Don't hesitate to ask for help!

Welcome aboard! 🚀
