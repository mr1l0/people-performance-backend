"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var HttpExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
let HttpExceptionFilter = HttpExceptionFilter_1 = class HttpExceptionFilter {
    logger = new common_1.Logger(HttpExceptionFilter_1.name);
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const status = exception.getStatus();
        const exceptionResponse = exception.getResponse();
        const requestId = request['requestId'] || response.getHeader('X-Request-ID');
        let errorCode = 'UNKNOWN_ERROR';
        let errorMessage = exception.message;
        let errorDetails;
        if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
            const responseObj = exceptionResponse;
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
        switch (status) {
            case common_1.HttpStatus.BAD_REQUEST:
                errorCode = errorCode === 'UNKNOWN_ERROR' ? 'BAD_REQUEST' : errorCode;
                break;
            case common_1.HttpStatus.UNAUTHORIZED:
                errorCode = 'UNAUTHORIZED';
                break;
            case common_1.HttpStatus.FORBIDDEN:
                errorCode = 'ACCESS_DENIED';
                break;
            case common_1.HttpStatus.NOT_FOUND:
                errorCode = 'NOT_FOUND';
                break;
            case common_1.HttpStatus.CONFLICT:
                errorCode = 'CONFLICT';
                break;
            case common_1.HttpStatus.UNPROCESSABLE_ENTITY:
                errorCode = 'VALIDATION_ERROR';
                break;
            case common_1.HttpStatus.TOO_MANY_REQUESTS:
                errorCode = 'RATE_LIMIT_EXCEEDED';
                break;
            case common_1.HttpStatus.INTERNAL_SERVER_ERROR:
                errorCode = 'INTERNAL_ERROR';
                break;
        }
        const errorResponse = {
            error: {
                code: errorCode,
                message: errorMessage,
                ...(errorDetails && { details: errorDetails }),
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            method: request.method,
            ...(requestId && { requestId: requestId }),
        };
        this.logger.error({
            type: 'http_exception',
            requestId,
            method: request.method,
            url: request.url,
            statusCode: status,
            errorCode,
            errorMessage,
            userId: request['user']?.sub,
            companyId: request['user']?.companyId,
            userAgent: request.headers['user-agent'],
            ip: request.ip || request.connection.remoteAddress,
            stack: exception.stack,
            timestamp: new Date().toISOString(),
        });
        response.status(status).json(errorResponse);
    }
};
exports.HttpExceptionFilter = HttpExceptionFilter;
exports.HttpExceptionFilter = HttpExceptionFilter = HttpExceptionFilter_1 = __decorate([
    (0, common_1.Catch)(common_1.HttpException)
], HttpExceptionFilter);
//# sourceMappingURL=http-exception.filter.js.map