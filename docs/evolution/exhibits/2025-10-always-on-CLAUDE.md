# CLAUDE.md - Optimized Guide for Claude Code

## 🎯 Quick Reference Architecture

```
backend/
├── domain/           # Pure business logic (NO frameworks)
├── application/      # Use cases and controllers
├── infrastructure/   # Technical implementations
├── configuration/    # Dependency injection
└── contracts/        # API documentation
```

### Quick Commit Types

`feat` ✨ | `fix` 🔧 | `refactor` 🔨 | `perf` 🚀 | `style` 💎 | `test` 🧪 | `docs` 📚 | `build` 🏗️ | `ci` ⚙️ | `ops` 🔧 | `chore` ♻️ | `revert` 🗑️

### PR Size Limits

**Max: 500 lines** | Split by layers if larger | One scope per PR | Green CI required

## ⚡ Priority Rules for Claude Code

### CRITICAL: Layer Dependencies

- **Domain** → Can ONLY call Domain
- **Application** → Can call Domain + Infrastructure
- **Infrastructure** → Can call Domain
- **Configuration** → Can call ALL layers
- **Contracts** → Documentation only

### CRITICAL: Naming Conventions

| Type                  | Convention               | Example                          |
| --------------------- | ------------------------ | -------------------------------- |
| **Domain Interface**  | `I` prefix + PascalCase  | `IUser`, `IOrderService`         |
| **Mongo Interface**   | `IM` prefix + PascalCase | `IMUser`, `IMOrder`              |
| **Enum**              | `E` prefix + PascalCase  | `EStatus`, `EUserType`           |
| **Enum Members**      | UPPER_SNAKE_CASE         | `ACTIVE`, `PENDING`              |
| **Classes**           | PascalCase               | `UserService`, `OrderController` |
| **Functions**         | camelCase                | `validateUser`, `calculateTotal` |
| **Constants**         | UPPER_SNAKE_CASE         | `JWT_SECRET`, `MAX_RETRIES`      |
| **Variables**         | camelCase                | `userName`, `orderTotal`         |
| **Unit Tests**        | `{name}.unit.test.ts`    | `user.unit.test.ts`              |
| **Integration Tests** | `{name}.int.test.ts`     | `user.int.test.ts`               |

## 🚀 Implementation Workflow

### Step 1: Domain Layer First

```typescript
// 1. Define domain interface
// src/domain/entity/interfaces/user.interface.ts
export interface IUser {
  id: string; // Always string, not ObjectId
  name: string;
  email: string;
  status: EUserStatus;
  createdAt: Date;
  updatedAt: Date;
}

// 2. Define enum
// src/domain/entity/enums/user-status.enum.ts
export enum EUserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  PENDING = "PENDING",
}

// 3. Define repository interface
// src/domain/repository/interfaces/user.repository.interface.ts
export interface IUserRepository {
  findById(id: string): Promise<IUser | null>;
  create(user: IUser): Promise<IUser>;
  update(id: string, user: Partial<IUser>): Promise<IUser>;
  delete(id: string): Promise<void>;
}
```

### Step 2: Infrastructure Implementation

```typescript
// src/infrastructure/persistence/mongo/models/user.model.ts
import { Schema, Document } from "mongoose";

export interface IMUser extends Document {
  _id: Types.ObjectId; // Mongo specific
  name: string;
  email: string;
  status: string;
}

// src/infrastructure/persistence/mongo/repositories/user.repository.ts
export class UserMongoRepository implements IUserRepository {
  async findById(id: string): Promise<IUser | null> {
    const user = await UserModel.findById(id);
    return user ? this.toDomain(user) : null;
  }

  private toDomain(mongoUser: IMUser): IUser {
    return {
      id: mongoUser._id.toString(), // Convert ObjectId to string
      name: mongoUser.name,
      email: mongoUser.email,
      status: mongoUser.status as EUserStatus,
      createdAt: mongoUser.createdAt,
      updatedAt: mongoUser.updatedAt,
    };
  }
}
```

### Step 3: Application Layer (Controllers & Use Cases)

```typescript
// src/application/controllers/user.controller.ts
export class UserController {
  constructor(
    private userService: IUserService,
    private userRepository: IUserRepository
  ) {}

  async getUserById(req: Request, res: Response): Promise<Response> {
    try {
      const { id } = req.params;
      const user = await this.userRepository.findById(id);

      if (!user) {
        return res.status(404).json({
          error: "User not found",
        });
      }

      return res.status(200).json(user);
    } catch (error) {
      return res.status(500).json({
        error: "Internal server error",
      });
    }
  }
}
```

### Step 4: Configuration (Dependency Injection)

```typescript
// src/configuration/factories/user.factory.ts
export class UserFactory {
  static createUserController(): UserController {
    const userRepository = new UserMongoRepository();
    const userService = new UserService(userRepository);
    return new UserController(userService, userRepository);
  }
}

// src/configuration/bootstrap.ts
export class Bootstrap {
  static async init(): Promise<Application> {
    await MongoConnection.connect();
    await RedisConnection.connect();

    const app = express();
    app.use(express.json());

    // Register routes with factories
    const userController = UserFactory.createUserController();
    app.get("/users/:id", (req, res) => userController.getUserById(req, res));

    return app;
  }
}
```

## 📋 Code Quality Checklist

### ✅ BEFORE Writing Code

- [ ] Identify the correct layer for implementation
- [ ] Check if domain interfaces exist (create if needed)
- [ ] Verify naming conventions match the pattern
- [ ] Ensure no cross-layer violations

### ✅ WHILE Writing Code

- [ ] Domain layer has NO framework dependencies
- [ ] Repository returns domain entities, not Mongo documents
- [ ] Controllers handle HTTP, services handle business logic
- [ ] All async functions use try-catch blocks
- [ ] Error messages are clear and actionable

### ✅ AFTER Writing Code

- [ ] Test coverage ≥ 80%
- [ ] No ESLint errors
- [ ] Documentation updated if needed
- [ ] Follows established patterns

## ❌ Common Mistakes to AVOID

### 1. Domain Layer Violations

```typescript
// ❌ WRONG - Domain importing framework
import { Request } from "express"; // NO!
import mongoose from "mongoose"; // NO!

// ✅ CORRECT - Pure TypeScript only
export interface IUser {
  id: string;
  name: string;
}
```

### 2. Incorrect ID Handling

```typescript
// ❌ WRONG - Exposing ObjectId
export interface IUser {
  _id: Types.ObjectId; // NO!
}

// ✅ CORRECT - String IDs in domain
export interface IUser {
  id: string; // YES!
}
```

### 3. Missing Error Handling

```typescript
// ❌ WRONG - No error handling
async getUserById(req, res) {
  const user = await this.userRepository.findById(req.params.id);
  return res.json(user);
}

// ✅ CORRECT - Proper error handling
async getUserById(req: Request, res: Response): Promise<Response> {
  try {
    const user = await this.userRepository.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}
```

## 🔧 Technology Stack Reference

| Category  | Technology            | Purpose           |
| --------- | --------------------- | ----------------- |
| Runtime   | Node.js + TypeScript  | Core platform     |
| Framework | Express.js            | HTTP server       |
| Database  | MongoDB + Mongoose    | Persistence       |
| Cache     | Redis                 | Performance       |
| Auth      | JWT + Passport.js     | Security          |
| Testing   | Jest                  | Quality assurance |
| Linting   | ESLint + Prettier     | Code consistency  |
| Docs      | OpenAPI 3.0 + Swagger | API documentation |

## 📝 Comment Guidelines

### Only Add Comments When Necessary

```typescript
// ❌ BAD - Obvious comment
// Get user by ID
const user = await userRepository.findById(userId);

// ✅ GOOD - Explains business logic
// Apply 10% bulk discount for orders over $1000
const discount = totalPrice > 1000 ? totalPrice * 0.1 : 0;
```

## 🎯 Quick Decision Tree

```
Need to implement something?
├── Is it business logic? → Domain Layer
├── Is it HTTP handling? → Application Layer (Controller)
├── Is it database/external service? → Infrastructure Layer
├── Is it wiring dependencies? → Configuration Layer
└── Is it API documentation? → Contracts Layer

PR too large (>500 lines)?
├── Can split by layers? → Create layer-by-layer PRs
├── Has distinct features? → Create feature-by-feature PRs
├── Has setup + logic? → Use feature flags for progressive PRs
├── Has refactoring mixed? → Separate refactor PR first
└── Is mostly generated? → Mark as Draft with justification
```

## 🚨 Critical Reminders

1. **ALWAYS** start with domain interfaces
2. **NEVER** put frameworks in domain layer
3. **ALWAYS** convert MongoDB ObjectIds to strings in domain
4. **NEVER** expose database models directly
5. **ALWAYS** handle errors properly with try-catch
6. **NEVER** mix business logic with HTTP handling
7. **ALWAYS** use dependency injection via factories
8. **NEVER** create tight coupling between layers
9. **ALWAYS** write tests with explicit route/method/status in name
10. **NEVER** use `mockImplementation` in individual tests (use `mockImplementationOnce`)
11. **ALWAYS** follow kebab-case for test file names
12. **NEVER** skip error scenario testing
13. **ALWAYS** use conventional commit format: `type(scope): subject`
14. **NEVER** use past tense in commit messages (use imperative mood)
15. **ALWAYS** reference issue numbers in commits when applicable
16. **NEVER** commit without running tests first
17. **ALWAYS** keep PRs under 500 lines (split by layers if needed)
18. **NEVER** mix unrelated changes in the same PR
19. **ALWAYS** ensure CI is green before requesting review
20. **NEVER** submit PR without updating documentation

## 📊 Response Format Standards

### Success Response

```json
{
  "data": { ... },
  "message": "Operation successful"
}
```

### Error Response

```json
{
  "error": "Descriptive error message",
  "code": "ERROR_CODE",
  "details": { ... }
}
```

### Pagination Response

```json
{
  "data": [ ... ],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

## 🧪 Testing Standards

### Test File Naming Convention

| Test Type               | Pattern                          | Example                                |
| ----------------------- | -------------------------------- | -------------------------------------- |
| **Unit Test**           | `{name}.unit.test.ts`            | `user.unit.test.ts`                    |
| **Integration Test**    | `{name}.int.test.ts`             | `user.int.test.ts`                     |
| **Complex Unit**        | `{entity}-{action}.unit.test.ts` | `user-updated.unit.test.ts`            |
| **Complex Integration** | `{entity}-{action}.int.test.ts`  | `product-updated-consumer.int.test.ts` |

**Always use kebab-case for test file names!**

### Test File Anatomy Example

`product-updated-consumer.int.test.ts`:

- `product` - Entity/class being tested
- `updated` - Related functionality (update/modification)
- `consumer` - Indicates Kafka consumer testing
- `int` - Integration test (vs `unit`)
- `test.ts` - Test file indicator

### Test Description Standards

#### Method 1: Inline Route Information

```typescript
it(`should return all users when authenticated
  status code: 200
  route: GET /api/users`, async () => {
  const res = await request(app).get("/api/users");
  expect(res.status).toBe(200);
});
```

#### Method 2: Route in Describe Block

```typescript
describe(`route: GET /api/users`, () => {
  it(`should return all users when authenticated
    status code: 200`, async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(200);
  });

  it(`should return 401 when no token provided
    status code: 401`, async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(401);
  });
});
```

### Integration Testing with Supertest

```typescript
import request from "supertest";
import { app } from "../../../configuration/bootstrap";

describe("UserController Integration Tests", () => {
  describe("route: POST /api/users", () => {
    it(`should create user successfully
      status code: 201`, async () => {
      const userData = {
        name: "John Doe",
        email: "john@example.com",
      };

      const res = await request(app)
        .post("/api/users")
        .send(userData)
        .set("Authorization", "Bearer token");

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty("id");
      expect(res.body.data.email).toBe(userData.email);
    });
  });
});
```

### Mock Implementation Guidelines

#### Global Mocks (setup-integration-tests.ts)

```typescript
// jest/setup-integration-tests.ts
import { RedisConnection } from "../infrastructure/cache/redis";

// Use mockImplementation for global test setup
jest.mock("../infrastructure/cache/redis");
(RedisConnection.get as jest.Mock).mockImplementation(() =>
  Promise.resolve(null)
);
```

#### Test-Specific Mocks

```typescript
// In specific test file
it("should handle cache hit", async () => {
  // Use mockImplementationOnce for single test case
  (RedisConnection.get as jest.Mock).mockImplementationOnce(() =>
    Promise.resolve({ id: "123", name: "Cached User" })
  );

  const res = await request(app).get("/api/users/123");
  expect(res.status).toBe(200);
  expect(res.body.data.name).toBe("Cached User");
});
```

### Unit Testing Best Practices

```typescript
// src/domain/services/__tests__/user.service.unit.test.ts
import { UserService } from "../user.service";
import { IUserRepository } from "../../repository/interfaces/user.repository.interface";

describe("UserService Unit Tests", () => {
  let userService: UserService;
  let mockRepository: jest.Mocked<IUserRepository>;

  beforeEach(() => {
    mockRepository = {
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByEmail: jest.fn(),
    };

    userService = new UserService(mockRepository);
  });

  describe("createUser", () => {
    it("should create user when email is unique", async () => {
      mockRepository.findByEmail.mockResolvedValueOnce(null);
      mockRepository.create.mockResolvedValueOnce({
        id: "123",
        name: "John",
        email: "john@test.com",
        status: EUserStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await userService.createUser({
        name: "John",
        email: "john@test.com",
      });

      expect(result).toHaveProperty("id");
      expect(mockRepository.findByEmail).toHaveBeenCalledWith("john@test.com");
      expect(mockRepository.create).toHaveBeenCalled();
    });

    it("should throw error when email already exists", async () => {
      mockRepository.findByEmail.mockResolvedValueOnce({
        id: "456",
        name: "Existing",
        email: "john@test.com",
        status: EUserStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(
        userService.createUser({
          name: "John",
          email: "john@test.com",
        })
      ).rejects.toThrow("User already exists with this email");
    });
  });
});
```

### Test Coverage Requirements

| Layer              | Minimum Coverage | Priority |
| ------------------ | ---------------- | -------- |
| **Domain**         | 90%              | Critical |
| **Application**    | 80%              | High     |
| **Infrastructure** | 70%              | Medium   |
| **Configuration**  | 60%              | Low      |

### Test Organization Structure

```
src/
├── domain/
│   └── services/
│       ├── user.service.ts
│       └── __tests__/
│           └── user.service.unit.test.ts
├── application/
│   └── controllers/
│       ├── user.controller.ts
│       └── __tests__/
│           └── user.controller.int.test.ts
└── infrastructure/
    └── persistence/
        └── mongo/
            └── repositories/
                ├── user.repository.ts
                └── __tests__/
                    └── user.repository.int.test.ts
```

### Testing Checklist

#### Before Writing Tests

- [ ] Identify test type (unit vs integration)
- [ ] Follow naming convention (`*.unit.test.ts` or `*.int.test.ts`)
- [ ] Prepare mocks and test data
- [ ] Structure tests with proper describe blocks

#### While Writing Tests

- [ ] Include route, method, and status code in test name
- [ ] Use `mockImplementationOnce` for test-specific behavior
- [ ] Test both success and error cases
- [ ] Verify all assertions are meaningful
- [ ] Clean up resources in afterEach/afterAll

#### After Writing Tests

- [ ] Run tests locally with coverage report
- [ ] Verify minimum coverage requirements met
- [ ] Check for console warnings or errors
- [ ] Ensure tests are deterministic (no flaky tests)

### Common Testing Patterns

#### Testing Error Scenarios

```typescript
describe("Error Handling", () => {
  it(`should return 404 when user not found
    status code: 404
    route: GET /api/users/:id`, async () => {
    const res = await request(app).get("/api/users/nonexistent");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
    expect(res.body.error).toBe("User not found");
  });

  it(`should return 500 on database error
    status code: 500
    route: GET /api/users`, async () => {
    // Force database error
    (UserModel.find as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error("Database connection failed"))
    );

    const res = await request(app).get("/api/users");
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Internal server error");
  });
});
```

#### Testing Async Operations

```typescript
it("should handle concurrent requests", async () => {
  const promises = Array.from({ length: 10 }, (_, i) =>
    request(app)
      .post("/api/users")
      .send({ name: `User ${i}`, email: `user${i}@test.com` })
  );

  const results = await Promise.all(promises);
  results.forEach((res, index) => {
    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe(`user${index}@test.com`);
  });
});
```

## 🔀 Pull Request Guidelines

### 📏 Size Rules (MANDATORY)

**Maximum Limit: 500 lines per PR** (additions + deletions combined)

| PR Size       | Lines   | Action                | Review Time |
| ------------- | ------- | --------------------- | ----------- |
| **Small**     | < 100   | ✅ Ideal              | ~15 min     |
| **Medium**    | 100-250 | ✅ Good               | ~30 min     |
| **Large**     | 250-500 | ⚠️ Consider splitting | ~1 hour     |
| **Too Large** | > 500   | ❌ Must split         | Hours/Days  |

### 🎯 Breaking Strategy by Layers

#### Strategy 1: Layer-by-Layer PRs

```bash
# PR 1: Domain Layer
git checkout -b feat/user-domain
# Implement domain interfaces, entities, enums
# ~150 lines

# PR 2: Infrastructure Layer
git checkout -b feat/user-infrastructure
# Implement repositories, database models
# ~200 lines

# PR 3: Application Layer
git checkout -b feat/user-application
# Implement controllers, DTOs
# ~150 lines

# PR 4: Configuration & Tests
git checkout -b feat/user-config-tests
# Wire dependencies, add integration tests
# ~200 lines
```

#### Strategy 2: Vertical Slice PRs

```bash
# PR 1: Basic CRUD
git checkout -b feat/user-basic-crud
# GET/POST endpoints with minimal logic
# ~300 lines

# PR 2: Advanced Features
git checkout -b feat/user-validation
# Add validation, business rules
# ~200 lines

# PR 3: Integration & Tests
git checkout -b feat/user-tests
# Complete test coverage
# ~200 lines
```

#### Strategy 3: Feature Flag Progressive PRs

```bash
# PR 1: Infrastructure Setup
git checkout -b feat/payment-setup
# Database models, basic repository
# ~200 lines

# PR 2: Core Logic (behind flag)
git checkout -b feat/payment-logic
# Service implementation with feature flag
# ~300 lines

# PR 3: API & Activation
git checkout -b feat/payment-api
# Controllers and flag activation
# ~200 lines
```

### 📝 PR Opening Workflow

```bash
# 1. Update your branch
git fetch origin
git rebase origin/main

# 2. Check PR size
git diff --shortstat origin/main

# 3. If > 500 lines, split using cherry-pick
git log --oneline origin/main..HEAD  # List commits
git checkout -b feat/user-part-1
git cherry-pick <commitA>..<commitB>  # Pick specific commits

# 4. Create PR with proper description
```

### 📋 PR Template

```markdown
## 📋 Type of Change

- [ ] 🐛 Bug fix (non-breaking change)
- [ ] ✨ New feature (non-breaking change)
- [ ] 💥 Breaking change (fix or feature with breaking changes)
- [ ] 📚 Documentation update
- [ ] 🔨 Refactoring
- [ ] 🧪 Test improvement

## 📝 Description

Brief description of what this PR does

## 🎯 Related Issues

Closes #(issue number)

## 📊 Size Check

- **Lines changed**: X (additions: Y, deletions: Z)
- **Files changed**: N

## ✅ Checklist

- [ ] PR has < 500 lines
- [ ] Tests are passing
- [ ] Linting is passing
- [ ] Documentation updated
- [ ] Follows architecture patterns
- [ ] No unrelated changes

## 🧪 Testing

Describe how to test these changes

## 📸 Screenshots (if applicable)

Add screenshots for UI changes
```

### 🔄 Breaking Down Large PRs

#### Example: Large Feature Implementation

**Original Scope**: User management system (1500+ lines)

**Split Strategy**:

```bash
# Branch structure
main
  └── feat/user-management (epic branch)
      ├── feat/user-domain (PR #1)
      ├── feat/user-repository (PR #2)
      ├── feat/user-service (PR #3)
      ├── feat/user-controller (PR #4)
      └── feat/user-tests (PR #5)
```

**PR Sequence**:

1. **PR #1: Domain Layer** (~200 lines)

```typescript
// domain/entity/interfaces/user.interface.ts
// domain/entity/enums/user-status.enum.ts
// domain/repository/interfaces/user.repository.interface.ts
```

2. **PR #2: Repository Implementation** (~250 lines)

```typescript
// infrastructure/persistence/mongo/models/user.model.ts
// infrastructure/persistence/mongo/repositories/user.repository.ts
```

3. **PR #3: Service Layer** (~200 lines)

```typescript
// domain/services/user.service.ts
// application/dto/user.dto.ts
```

4. **PR #4: Controller & Routes** (~200 lines)

```typescript
// application/controllers/user.controller.ts
// application/routes/user.routes.ts
```

5. **PR #5: Tests & Documentation** (~300 lines)

```typescript
// **/__tests__/*.test.ts
// contracts/user-api.yaml
```

### 🚫 PR Scope Rules

#### ✅ Should Include

- Code for a single feature/fix
- Related tests for that code
- Documentation for that feature
- Migration scripts if needed

#### ❌ Should NOT Include

- Unrelated refactoring
- Format-only changes mixed with logic
- Multiple features
- "While I'm here" fixes

**Wrong PR**:

```bash
git diff --stat
# user.controller.ts     | 150 +++
# user.service.ts        | 200 +++
# order.controller.ts    | 100 +++  # ❌ Unrelated
# .prettierrc           |   5 +-    # ❌ Unrelated
# package.json          |  10 +-    # ❌ Unrelated
```

**Correct PRs**:

```bash
# PR 1: User feature
# user.controller.ts     | 150 +++
# user.service.ts        | 200 +++
# user.test.ts          | 100 +++

# PR 2: Order feature (separate)
# order.controller.ts    | 100 +++

# PR 3: Chore updates (separate)
# .prettierrc           |   5 +-
# package.json          |  10 +-
```

### 📊 PR Review Checklist

#### For PR Author

- [ ] Size is under 500 lines
- [ ] Single scope/purpose
- [ ] Tests included and passing
- [ ] Linting passing (`yarn lint`)
- [ ] Documentation updated
- [ ] PR description is complete
- [ ] CI is green
- [ ] No console.logs or debug code

#### For Reviewer

- [ ] Verify size compliance
- [ ] Check style guide adherence
- [ ] Validate functional correctness
- [ ] Assess test coverage
- [ ] Review performance implications
- [ ] Check security considerations
- [ ] Verify logs and monitoring

### 🎌 Feature Flags Strategy

```typescript
// infrastructure/config/feature-flags.ts
export const FeatureFlags = {
  NEW_PAYMENT_SYSTEM: process.env.FF_NEW_PAYMENT === "true",
  ENHANCED_VALIDATION: process.env.FF_VALIDATION === "true",
};

// application/controllers/payment.controller.ts
if (FeatureFlags.NEW_PAYMENT_SYSTEM) {
  // New implementation
  return this.newPaymentService.process(data);
} else {
  // Old implementation
  return this.legacyPaymentService.process(data);
}
```

### 🔧 Git Commands for PR Management

```bash
# Check diff size before PR
git diff --shortstat origin/main

# Interactive rebase to clean commits
git rebase -i origin/main

# Cherry-pick specific commits for splitting
git cherry-pick <start-commit>..<end-commit>

# Create PR-ready branch
git checkout -b feat/specific-feature

# Squash commits if needed
git rebase -i HEAD~3  # Last 3 commits

# Update PR after review
git push --force-with-lease origin feat/branch
```

### 📈 PR Size Examples by Layer

| Layer              | Typical PR Size | What's Included             |
| ------------------ | --------------- | --------------------------- |
| **Domain**         | 100-200 lines   | Interfaces, enums, entities |
| **Infrastructure** | 200-300 lines   | Repository impl, models     |
| **Application**    | 150-250 lines   | Controllers, DTOs           |
| **Configuration**  | 100-150 lines   | DI, bootstrap               |
| **Tests**          | 200-400 lines   | Unit + integration tests    |
| **Documentation**  | 50-150 lines    | OpenAPI, README updates     |

### 🚀 TL;DR - PR Quick Rules

- 🔹 **≤ 500 lines** - Split or justify exceptions
- 🔹 **Follow style guide** - Always run linters
- 🔹 **One scope per PR** - Don't mix features
- 🔹 **Complete description** - Use PR template
- 🔹 **Green CI required** - Before requesting review
- 🔹 **Layer strategy** - Split by architecture layers
- 🔹 **Feature flags** - For risky changes
- 🔹 **Visual proof** - Screenshots for UI changes

### 🔴 CRITICAL: PR Size Enforcement

```javascript
// Example PR size check (CI/CD)
const MAX_PR_SIZE = 500;
const changes = additions + deletions;

if (changes > MAX_PR_SIZE && !isDraft) {
  throw new Error(`
    PR too large: ${changes} lines changed (max: ${MAX_PR_SIZE})
    Please split into smaller PRs or mark as Draft with justification
  `);
}
```

## 📝 Commit Convention Standards

### Commit Types and Format

| Type         | Emoji | Purpose                                   | Example                                |
| ------------ | ----- | ----------------------------------------- | -------------------------------------- |
| **feat**     | ✨    | Add new functionality                     | `feat(auth): add JWT support`          |
| **fix**      | 🔧    | Fix a bug                                 | `fix(api): handle null response`       |
| **refactor** | 🔨    | Refactor code without changing behavior   | `refactor(core): cleanup utils`        |
| **perf**     | 🚀    | Improve performance                       | `perf(db): reduce query time`          |
| **style**    | 💎    | Adjust code style or formatting           | `style: format code with prettier`     |
| **test**     | 🧪    | Add or fix tests                          | `test(api): add integration tests`     |
| **docs**     | 📚    | Update documentation                      | `docs(readme): update usage section`   |
| **build**    | 🏗️    | Alter build dependencies or configs       | `build(deps): bump axios to 1.7.0`     |
| **ci**       | ⚙️    | Adjust CI scripts or configurations       | `ci(actions): update node version`     |
| **ops**      | 🔧    | Modify infrastructure or deploy processes | `ops(docker): add production compose`  |
| **chore**    | ♻️    | Perform tasks that don't affect code      | `chore: remove unused scripts`         |
| **revert**   | 🗑️    | Revert a previous change                  | `revert: feat(api): add user endpoint` |

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

#### Examples:

**Simple commit:**

```bash
git commit -m "feat(user): add email validation"
```

**Detailed commit:**

```bash
git commit -m "fix(auth): resolve token expiration issue

- Fixed JWT token not refreshing properly
- Added retry logic for failed requests
- Updated error handling in middleware

Closes #123"
```

**Breaking change:**

```bash
git commit -m "feat(api)!: change user endpoint structure

BREAKING CHANGE: User endpoint now returns nested data structure
- Changed from flat response to nested object
- Added pagination metadata
- Removed deprecated fields

Migration guide in docs/migration-v2.md"
```

### Commit Guidelines

#### Scope Guidelines

Use specific scopes to indicate the affected area:

- **Layer scopes**: `domain`, `application`, `infrastructure`, `config`
- **Feature scopes**: `auth`, `user`, `order`, `payment`
- **Tech scopes**: `db`, `cache`, `api`, `kafka`
- **General scopes**: `deps`, `docker`, `ci`

#### Subject Rules

- Use imperative mood ("add" not "adds" or "added")
- Don't capitalize first letter
- No period at the end
- Maximum 50 characters

#### Body Rules (optional)

- Explain **what** and **why** vs. how
- Wrap at 72 characters
- Separate from subject with blank line
- Use bullet points for multiple items

### Commit Workflow Examples

#### Feature Development

```bash
# Start feature
git commit -m "feat(order): add order creation endpoint"

# Add tests
git commit -m "test(order): add unit tests for order service"

# Fix issues
git commit -m "fix(order): validate product availability"

# Update docs
git commit -m "docs(api): add order endpoint documentation"
```

#### Bug Fix Workflow

```bash
# Identify and fix bug
git commit -m "fix(cache): resolve memory leak in Redis connection"

# Add regression test
git commit -m "test(cache): add test for connection cleanup"
```

#### Refactoring Workflow

```bash
# Refactor code
git commit -m "refactor(user): extract validation logic to separate module"

# Update tests
git commit -m "test(user): update tests for new validation module"

# Clean up
git commit -m "style(user): format code with prettier"
```

### Pre-commit Checklist

- [ ] Commit type is appropriate for the change
- [ ] Scope accurately reflects the affected area
- [ ] Subject is in imperative mood
- [ ] Subject is under 50 characters
- [ ] Tests are passing
- [ ] Linting is passing
- [ ] Breaking changes are clearly marked
- [ ] Related issue numbers are referenced

### Common Patterns by Layer

#### Domain Layer Commits

```bash
git commit -m "feat(domain): add user entity interface"
git commit -m "refactor(domain): simplify validation logic"
git commit -m "test(domain): add user service unit tests"
```

#### Application Layer Commits

```bash
git commit -m "feat(api): add user controller endpoints"
git commit -m "fix(api): handle 404 errors properly"
git commit -m "perf(api): add response caching"
```

#### Infrastructure Layer Commits

```bash
git commit -m "feat(db): add user repository implementation"
git commit -m "fix(cache): resolve Redis connection timeout"
git commit -m "ops(docker): add MongoDB to compose file"
```

#### Configuration Layer Commits

```bash
git commit -m "feat(config): add dependency injection factory"
git commit -m "build(deps): update mongoose to v7.0.0"
git commit -m "ci(github): add automated testing workflow"
```

### Git Hooks Configuration

Add to `.gitmessage` for commit template:

```
# <type>(<scope>): <subject>
#
# <body>
#
# <footer>
#
# Types: feat, fix, refactor, perf, style, test, docs, build, ci, ops, chore, revert
# Scope: domain, application, infrastructure, config, auth, user, api, db, etc.
# Subject: imperative mood, max 50 chars
# Body: explain what and why (optional)
# Footer: breaking changes, issue refs (optional)
```

Configure git to use template:

```bash
git config --global commit.template .gitmessage
```

## 🔍 Quick Layer Reference

### Domain (`/domain`)

- **Purpose**: Business logic only
- **Can import**: Nothing external
- **Exports**: Interfaces, Enums, Pure functions
- **Never contains**: Express, Mongoose, Redis, etc.

### Application (`/application`)

- **Purpose**: Orchestration and HTTP
- **Can import**: Domain + Infrastructure
- **Contains**: Controllers, Use Cases, DTOs
- **Handles**: Request/Response, Validation

### Infrastructure (`/infrastructure`)

- **Purpose**: External integrations
- **Can import**: Domain interfaces
- **Contains**: DB repos, Cache, External APIs
- **Implements**: Domain interfaces

### Configuration (`/configuration`)

- **Purpose**: Wiring and bootstrap
- **Can import**: Everything
- **Contains**: Factories, DI, App startup
- **Creates**: Instances with dependencies

### Contracts (`/contracts`)

- **Purpose**: API documentation
- **Contains**: OpenAPI specs, Schemas
- **Format**: YAML files
- **Never**: Contains implementation

---

**Use this guide for EVERY implementation. Follow patterns EXACTLY as shown.**
