import { ExceptionFilter, ArgumentsHost, HttpException } from '@nestjs/common';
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
export declare class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger;
    catch(exception: HttpException, host: ArgumentsHost): void;
}
