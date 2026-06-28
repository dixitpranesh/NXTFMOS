import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ProblemDetail } from '@fmos/shared-types';
import { AppError } from './errors.js';
import { ZodError } from 'zod';

export function sendProblem(reply: FastifyReply, problem: ProblemDetail) {
  return reply
    .header('Content-Type', 'application/problem+json')
    .status(problem.status)
    .send(problem);
}

export function errorHandler(
  error: Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const correlationId = request.id;

  if (error instanceof AppError) {
    return sendProblem(reply, {
      type: error.type,
      title: error.title,
      status: error.statusCode,
      detail: error.detail,
      instance: correlationId,
      errors: error.errors,
    });
  }

  if (error instanceof ZodError) {
    return sendProblem(reply, {
      type: 'https://fmos.io/errors/validation',
      title: 'Bad Request',
      status: 400,
      detail: 'Validation failed',
      instance: correlationId,
      errors: error.errors.map((e) => ({
        field: e.path.join('.') || 'body',
        message: e.message,
      })),
    });
  }

  if ('statusCode' in error && typeof error.statusCode === 'number' && error.statusCode < 500) {
    return sendProblem(reply, {
      type: 'https://fmos.io/errors/client',
      title: error.message || 'Bad Request',
      status: error.statusCode,
      detail: error.message,
      instance: correlationId,
    });
  }

  request.log.error(error);

  return sendProblem(reply, {
    type: 'https://fmos.io/errors/internal',
    title: 'Internal Server Error',
    status: 500,
    detail: 'An unexpected error occurred',
    instance: correlationId,
  });
}
