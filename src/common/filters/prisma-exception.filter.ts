import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { PrismaClientKnownRequestError, PrismaClientValidationError } from '@prisma/client/runtime/library';
import { Request, Response } from 'express';
import { ErrorResponse } from './http-exception.filter';

@Catch(PrismaClientKnownRequestError, PrismaClientValidationError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(
    exception: PrismaClientKnownRequestError | PrismaClientValidationError,
    host: ArgumentsHost,
  ) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = (request as any).requestId || response.getHeader('X-Request-ID');

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = 'DATABASE_ERROR';
    let errorMessage = 'An error occurred while processing your request';

    if (exception instanceof PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          errorCode = 'DUPLICATE_ENTRY';
          errorMessage = 'A record with this information already exists';
          break;
        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          errorCode = 'RECORD_NOT_FOUND';
          errorMessage = 'The requested record was not found';
          break;
        case 'P2003':
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'FOREIGN_KEY_CONSTRAINT';
          errorMessage = 'Cannot perform this operation due to related records';
          break;
        case 'P2004':
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'CONSTRAINT_VIOLATION';
          errorMessage = 'A database constraint was violated';
          break;
        case 'P2014':
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'INVALID_RELATION';
          errorMessage = 'The change would violate a required relation';
          break;
        case 'P2021':
          status = HttpStatus.INTERNAL_SERVER_ERROR;
          errorCode = 'TABLE_NOT_FOUND';
          errorMessage = 'Database table does not exist';
          break;
        case 'P2022':
          status = HttpStatus.INTERNAL_SERVER_ERROR;
          errorCode = 'COLUMN_NOT_FOUND';
          errorMessage = 'Database column does not exist';
          break;
        default:
          errorMessage = exception.message;
      }
    } else if (exception instanceof PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      errorCode = 'VALIDATION_ERROR';
      errorMessage = 'Invalid data provided';
    }

    const errorResponse: ErrorResponse = {
      error: {
        code: errorCode,
        message: errorMessage,
      },
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      ...(requestId && { requestId: requestId as string }),
    };

    // Log error for monitoring
    this.logger.error({
      type: 'prisma_exception',
      requestId,
      method: request.method,
      url: request.url,
      statusCode: status,
      errorCode,
      prismaCode: exception instanceof PrismaClientKnownRequestError ? exception.code : 'VALIDATION',
      errorMessage: exception.message,
      userId: (request as any).user?.sub,
      companyId: (request as any).user?.companyId,
      timestamp: new Date().toISOString(),
    });

    response.status(status).json(errorResponse);
  }
}
