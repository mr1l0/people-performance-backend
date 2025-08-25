"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var LoggingInterceptor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoggingInterceptor = void 0;
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
const uuid_1 = require("uuid");
let LoggingInterceptor = LoggingInterceptor_1 = class LoggingInterceptor {
    logger = new common_1.Logger(LoggingInterceptor_1.name);
    intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        const { method, url, headers, body, query, params } = request;
        const requestId = headers['x-request-id'] || (0, uuid_1.v4)();
        request['requestId'] = requestId;
        response.setHeader('X-Request-ID', requestId);
        const user = request['user'];
        const userId = user?.sub || user?.id;
        const companyId = user?.companyId || user?.company_id;
        const startTime = Date.now();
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
        return next.handle().pipe((0, operators_1.tap)({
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
        }));
    }
};
exports.LoggingInterceptor = LoggingInterceptor;
exports.LoggingInterceptor = LoggingInterceptor = LoggingInterceptor_1 = __decorate([
    (0, common_1.Injectable)()
], LoggingInterceptor);
//# sourceMappingURL=logging.interceptor.js.map