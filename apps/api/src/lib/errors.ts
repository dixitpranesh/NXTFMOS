export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly title: string,
    public readonly detail?: string,
    public readonly type = 'about:blank',
    public readonly errors?: Array<{ field: string; message: string }>,
  ) {
    super(detail ?? title);
    this.name = 'AppError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(detail = 'Authentication required') {
    super(401, 'Unauthorized', detail, 'https://fmos.io/errors/unauthorized');
  }
}

export class ForbiddenError extends AppError {
  constructor(detail = 'Insufficient permissions') {
    super(403, 'Forbidden', detail, 'https://fmos.io/errors/forbidden');
  }
}

export class NotFoundError extends AppError {
  constructor(detail = 'Resource not found') {
    super(404, 'Not Found', detail, 'https://fmos.io/errors/not-found');
  }
}

export class ConflictError extends AppError {
  constructor(detail = 'Resource conflict') {
    super(409, 'Conflict', detail, 'https://fmos.io/errors/conflict');
  }
}

export class ValidationError extends AppError {
  constructor(errors: Array<{ field: string; message: string }>, detail = 'Validation failed') {
    super(400, 'Bad Request', detail, 'https://fmos.io/errors/validation', errors);
  }
}

export class BusinessRuleError extends AppError {
  constructor(detail: string, code = 'business_rule_violation') {
    super(422, 'Unprocessable Entity', detail, `https://fmos.io/errors/${code}`);
  }
}

export class EditLockedError extends AppError {
  constructor(detail = 'Project is locked for editing') {
    super(423, 'Locked', detail, 'https://fmos.io/errors/edit-locked');
  }
}
