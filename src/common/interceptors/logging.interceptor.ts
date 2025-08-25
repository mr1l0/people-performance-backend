import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, url, headers, body, query, params } = request;
    
    // Generate request ID if not present
    const requestId = headers['x-request-id'] || uuidv4();
    (request as any)['requestId'] = requestId;
    response.setHeader('X-Request-ID', requestId);

    // Extract user info from JWT if available
    const user = request['user'] as any;
    const userId = user?.sub || user?.id;
    const companyId = user?.companyId || user?.company_id;

    const startTime = Date.now();

    // Log incoming request
    this.logger.log({
      type: 'request',
      requestId,
      method,
      url,
      userId,
      companyId,
      userAgent: headers['user-agent'],
      ip: request.ip || request.connection.remoteAddress,
      query: Object.keys(query).length > 0 ? query : undefined,
      params: Object.keys(params).length > 0 ? params : undefined,
      bodySize: body ? JSON.stringify(body).length : 0,
      timestamp: new Date().toISOString(),
    });

    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = Date.now() - startTime;
          
          this.logger.log({
            type: 'response',
            requestId,
            method,
            url,
            userId,
            companyId,
            statusCode: response.statusCode,
            duration,
            responseSize: data ? JSON.stringify(data).length : 0,
            timestamp: new Date().toISOString(),
          });
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          
          this.logger.error({
            type: 'error',
            requestId,
            method,
            url,
            userId,
            companyId,
            statusCode: response.statusCode,
            duration,
            error: {
              name: error.name,
              message: error.message,
              stack: error.stack,
            },
            timestamp: new Date().toISOString(),
          });
        },
      }),
    );
  }
}