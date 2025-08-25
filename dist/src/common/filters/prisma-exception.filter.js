"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var PrismaExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
const library_1 = require("@prisma/client/runtime/library");
let PrismaExceptionFilter = PrismaExceptionFilter_1 = class PrismaExceptionFilter {
    logger = new common_1.Logger(PrismaExceptionFilter_1.name);
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const requestId = request.requestId || response.getHeader('X-Request-ID');
        let status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let errorCode = 'DATABASE_ERROR';
        let errorMessage = 'An error occurred while processing your request';
        if (exception instanceof library_1.PrismaClientKnownRequestError) {
            switch (exception.code) {
                case 'P2002':
                    status = common_1.HttpStatus.CONFLICT;
                    errorCode = 'DUPLICATE_ENTRY';
                    errorMessage = 'A record with this information already exists';
                    break;
                case 'P2025':
                    status = common_1.HttpStatus.NOT_FOUND;
                    errorCode = 'RECORD_NOT_FOUND';
                    errorMessage = 'The requested record was not found';
                    break;
                case 'P2003':
                    status = common_1.HttpStatus.BAD_REQUEST;
                    errorCode = 'FOREIGN_KEY_CONSTRAINT';
                    errorMessage = 'Cannot perform this operation due to related records';
                    break;
                case 'P2004':
                    status = common_1.HttpStatus.BAD_REQUEST;
                    errorCode = 'CONSTRAINT_VIOLATION';
                    errorMessage = 'A database constraint was violated';
                    break;
                case 'P2014':
                    status = common_1.HttpStatus.BAD_REQUEST;
                    errorCode = 'INVALID_RELATION';
                    errorMessage = 'The change would violate a required relation';
                    break;
                case 'P2021':
                    status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
                    errorCode = 'TABLE_NOT_FOUND';
                    errorMessage = 'Database table does not exist';
                    break;
                case 'P2022':
                    status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
                    errorCode = 'COLUMN_NOT_FOUND';
                    errorMessage = 'Database column does not exist';
                    break;
                default:
                    errorMessage = exception.message;
            }
        }
        else if (exception instanceof library_1.PrismaClientValidationError) {
            status = common_1.HttpStatus.BAD_REQUEST;
            errorCode = 'VALIDATION_ERROR';
            errorMessage = 'Invalid data provided';
        }
        const errorResponse = {
            error: {
                code: errorCode,
                message: errorMessage,
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            method: request.method,
            ...(requestId && { requestId: requestId }),
        };
        this.logger.error({
            type: 'prisma_exception',
            requestId,
            method: request.method,
            url: request.url,
            statusCode: status,
            errorCode,
            prismaCode: exception instanceof library_1.PrismaClientKnownRequestError ? exception.code : 'VALIDATION',
            errorMessage: exception.message,
            userId: request.user?.sub,
            companyId: request.user?.companyId,
            timestamp: new Date().toISOString(),
        });
        response.status(status).json(errorResponse);
    }
};
exports.PrismaExceptionFilter = PrismaExceptionFilter;
exports.PrismaExceptionFilter = PrismaExceptionFilter = PrismaExceptionFilter_1 = __decorate([
    (0, common_1.Catch)(library_1.PrismaClientKnownRequestError, library_1.PrismaClientValidationError)
], PrismaExceptionFilter);
//# sourceMappingURL=prisma-exception.filter.js.map