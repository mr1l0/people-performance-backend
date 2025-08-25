declare const _default: () => {
    port: number;
    database: {
        url: string | undefined;
    };
    jwt: {
        secret: string | undefined;
        accessExpiration: string;
        accessExpirationSeconds: number;
        refreshExpirationDays: number;
    };
    redis: {
        host: string;
        port: number;
        password: string | undefined;
        db: number;
    };
    cors: {
        origin: string[];
        credentials: boolean;
    };
    rateLimit: {
        ttl: number;
        limit: number;
    };
    logging: {
        level: string;
        prettyPrint: boolean;
    };
    security: {
        bcryptRounds: number;
        sessionSecret: string | undefined;
    };
    openTelemetry: {
        serviceName: string;
        serviceVersion: string;
        endpoint: string | undefined;
    };
    webhook: {
        secret: string | undefined;
    };
    email: {
        host: string | undefined;
        port: number;
        secure: boolean;
        user: string | undefined;
        password: string | undefined;
        from: string | undefined;
    };
};
export default _default;
