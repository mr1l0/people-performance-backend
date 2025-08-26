import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Response } from 'express';

export interface ApiResponse<T> {
  data: T;
  meta?: {
    count?: number;
    total?: number;
    page?: number;
    limit?: number;
    nextCursor?: string;
    prevCursor?: string;
  };
  timestamp: string;
  requestId: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const response = context.switchToHttp().getResponse<Response>();
    const request = context.switchToHttp().getRequest();
    const requestId = request['requestId'] || response.getHeader('X-Request-ID');

    return next.handle().pipe(
      map((data) => {
        // If data is already wrapped (e.g., from pagination), return as is
        if (data && typeof data === 'object' && 'data' in data && 'meta' in data) {
          return {
            ...data,
            timestamp: new Date().toISOString(),
            requestId: requestId as string,
          };
        }

        // Wrap single response
        return {
          data,
          timestamp: new Date().toISOString(),
          requestId: requestId as string,
        };
      }),
    );
  }
}
