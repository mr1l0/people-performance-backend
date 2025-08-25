import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
  path: string;
  method: string;
  requestId?: string;
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    const requestId = (request as any)['requestId'] || response.getHeader('X-Request-ID');

    let errorCode = 'UNKNOWN_ERROR';
    let errorMessage = exception.message;
    let errorDetails: any;

    // Handle different types of exception responses
    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const responseObj = exceptionResponse as any;
      
      if (responseObj.message) {
        errorMessage = Array.isArray(responseObj.message) 
          ? responseObj.message.join(', ') 
          : responseObj.message;
      }
      
      if (responseObj.error) {
        errorCode = responseObj.error;
      }
      
      if (responseObj.details) {
        errorDetails = responseObj.details;
      }
    }

    // Map HTTP status to error codes
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        errorCode = errorCode === 'UNKNOWN_ERROR' ? 'BAD_REQUEST' : errorCode;
        break;
      case HttpStatus.UNAUTHORIZED:
        errorCode = 'UNAUTHORIZED';
        break;
      case HttpStatus.FORBIDDEN:
        errorCode = 'ACCESS_DENIED';
        break;
      case HttpStatus.NOT_FOUND:
        errorCode = 'NOT_FOUND';
        break;
      case HttpStatus.CONFLICT:
        errorCode = 'CONFLICT';
        break;
      case HttpStatus.UNPROCESSABLE_ENTITY:
        errorCode = 'VALIDATION_ERROR';
        break;
      case HttpStatus.TOO_MANY_REQUESTS:
        errorCode = 'RATE_LIMIT_EXCEEDED';
        break;
      case HttpStatus.INTERNAL_SERVER_ERROR:
        errorCode = 'INTERNAL_ERROR';
        break;
    }

    const errorResponse: ErrorResponse = {
      error: {
        code: errorCode,
        message: errorMessage,
        ...(errorDetails && { details: errorDetails }),
      },
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      ...(requestId && { requestId: requestId as string }),
    };

    // Log error for monitoring
    this.logger.error({
      type: 'http_exception',
      requestId,
      method: request.method,
      url: request.url,
      statusCode: status,
      errorCode,
      errorMessage,
      userId: (request['user'] as any)?.sub,
      companyId: (request['user'] as any)?.companyId,
      userAgent: request.headers['user-agent'],
      ip: request.ip || request.connection.remoteAddress,
      stack: exception.stack,
      timestamp: new Date().toISOString(),
    });

    response.status(status).json(errorResponse);
  }
}