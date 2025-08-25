# People Performance OS - Backend

## 🎯 Visão Geral

API Backend do sistema People Performance OS desenvolvida com **NestJS + TypeScript + Prisma (MySQL 8)**. Fornece recursos seguros, performáticos e escaláveis para gestão de performance organizacional com suporte completo a **multi-tenancy**, **RBAC + ABAC** e conformidade com **LGPD**.

## 🚀 Funcionalidades Principais

- **Autenticação JWT** com refresh tokens e sessões
- **Multi-tenancy** com isolamento por empresa
- **RBAC** (Role-Based Access Control) + **ABAC** (Attribute-Based Access Control)
- **OKRs** (Objectives and Key Results) com ciclos e check-ins
- **Gestão de Skills** com avaliações e relatórios de gaps
- **Feedback e Kudos** entre colaboradores
- **One-on-Ones** com ações vinculadas
- **Pesquisas** (eNPS, clima, engajamento)
- **Relatórios** agregados com views otimizadas
- **Auditoria** completa de ações
- **Webhooks** para integrações
- **Observabilidade** com logs estruturados, métricas e traces

## 🛠️ Stack Tecnológica

- **Runtime**: Node.js 20+
- **Framework**: NestJS
- **Linguagem**: TypeScript (strict mode)
- **Database**: MySQL 8 com Prisma ORM
- **Cache**: Redis
- **Autenticação**: JWT (HS256) + Argon2
- **Validação**: class-validator + class-transformer
- **Documentação**: OpenAPI 3.1 (Swagger)
- **Logs**: Pino (JSON structured)
- **Observabilidade**: OpenTelemetry
- **Testes**: Jest + Supertest
- **Containerização**: Docker + Docker Compose

## 📋 Pré-requisitos

- Node.js 20+
- MySQL 8.0+
- Redis 7+
- npm ou yarn

## 🚀 Instalação e Configuração

### 1. Clone o repositório
```bash
git clone <repository-url>
cd people-performance-backend
```

### 2. Instale as dependências
```bash
npm install
```

### 3. Configure as variáveis de ambiente
```bash
cp .env.example .env
# Edite o arquivo .env com suas configurações
```

### 4. Configure o banco de dados
```bash
# Gere o cliente Prisma
npx prisma generate

# Execute as migrações
npx prisma migrate deploy

# (Opcional) Popule com dados iniciais
npx prisma db seed
```

### 5. Inicie a aplicação
```bash
# Desenvolvimento
npm run start:dev

# Produção
npm run build
npm run start:prod
```

## 🐳 Docker

### Desenvolvimento com Docker Compose
```bash
# Inicia MySQL e Redis
docker-compose up mysql redis -d

# Execute as migrações
npx prisma migrate deploy

# Inicie a aplicação localmente
npm run start:dev
```

### Produção com Docker
```bash
# Build e start completo
docker-compose up --build

# Ou apenas os serviços
docker-compose up mysql redis app
```

## 📚 Documentação da API

Após iniciar a aplicação, acesse:
- **Swagger UI**: http://localhost:3000/docs
- **OpenAPI JSON**: http://localhost:3000/docs-json
- **Health Check**: http://localhost:3000/health

## 🔐 Autenticação

### Login
```bash
POST /v1/auth/login
{
  "email": "user@company.com",
  "password": "password123"
}
```

### Refresh Token
```bash
POST /v1/auth/refresh
{
  "refreshToken": "your-refresh-token"
}
```

### Uso do Token
```bash
Authorization: Bearer <access-token>
```

## 🏗️ Estrutura do Projeto

```
src/
├── auth/                 # Autenticação e autorização
│   ├── guards/          # Guards JWT, RBAC, ABAC
│   ├── strategies/      # Passport strategies
│   └── dto/            # DTOs de autenticação
├── users/               # Gestão de usuários
├── teams/               # Gestão de equipes
├── okr/                 # OKRs e ciclos
├── skills/              # Skills e avaliações
├── feedback/            # Feedback e kudos
├── survey/              # Pesquisas
├── reports/             # Relatórios agregados
├── access/              # RBAC e ABAC
├── integration/         # Webhooks e integrações
├── common/              # Utilitários compartilhados
│   ├── decorators/     # Decorators customizados
│   ├── filters/        # Exception filters
│   ├── interceptors/   # Interceptors
│   └── middleware/     # Middlewares
├── config/              # Configurações
└── prisma/              # Prisma service
```

## 🧪 Testes

```bash
# Testes unitários
npm run test

# Testes e2e
npm run test:e2e

# Coverage
npm run test:cov

# Watch mode
npm run test:watch
```

## 📊 Observabilidade

### Logs
- Formato JSON estruturado
- Níveis: error, warn, info, debug
- Inclui: requestId, userId, companyId, timestamp

### Métricas
- Endpoint: `/metrics` (Prometheus format)
- HTTP requests, latency, database connections
- Custom business metrics

### Health Check
- Endpoint: `/health`
- Verifica: Database, Redis, External APIs

### Tracing
- OpenTelemetry integration
- HTTP requests e database queries
- Distributed tracing support

## 🔒 Segurança

### Multi-tenancy
- Isolamento por `company_id`
- Derivado sempre do token JWT
- Nunca aceito via body/query params

### RBAC (Role-Based Access Control)
- Papéis: admin, hr, manager, employee
- Escopo: company, org_unit, team, individual
- Verificação em tempo real

### ABAC (Attribute-Based Access Control)
- Políticas baseadas em atributos
- Condições dinâmicas (tempo, IP, etc.)
- Precedência: deny > allow

### LGPD/Privacidade
- Minimização de dados PII
- Agregação com thresholds
- Auditoria completa

### Outras Proteções
- Rate limiting
- CORS restrito
- Helmet security headers
- Input validation e sanitização
- SQL injection protection (Prisma)
- XSS protection

## 🚀 Deploy

### Variáveis de Ambiente Obrigatórias
```bash
DATABASE_URL=mysql://user:pass@host:3306/db
JWT_SECRET=your-super-secret-key
REDIS_HOST=redis-host
REDIS_PORT=6379
```

### Docker Production
```bash
# Build da imagem
docker build -t people-performance-backend .

# Run container
docker run -p 3000:3000 \
  -e DATABASE_URL=mysql://... \
  -e JWT_SECRET=... \
  people-performance-backend
```

### Kubernetes
```yaml
# Exemplo de deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: people-performance-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: people-performance-backend
  template:
    metadata:
      labels:
        app: people-performance-backend
    spec:
      containers:
      - name: app
        image: people-performance-backend:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

## 📞 Suporte

Para suporte e dúvidas:
- 📧 Email: support@peopleperformance.com
- 📖 Documentação: [docs.peopleperformance.com](https://docs.peopleperformance.com)
- 🐛 Issues: [GitHub Issues](https://github.com/company/people-performance-backend/issues)

---

**People Performance OS** - Transformando a gestão de pessoas através da tecnologia 🚀