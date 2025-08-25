#!/bin/bash

# People Performance OS - Development Setup Script
# This script sets up the development environment

set -e

echo "🚀 People Performance OS - Development Setup"
echo "============================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 20+ first."
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 20 ]; then
        print_error "Node.js version 20+ is required. Current version: $(node --version)"
        exit 1
    fi
    
    print_success "Node.js $(node --version) is installed"
}

# Check if npm is installed
check_npm() {
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    
    print_success "npm $(npm --version) is installed"
}

# Check if Docker is installed and running
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_warning "Docker is not installed. You'll need to set up MySQL and Redis manually."
        return 1
    fi
    
    if ! docker info &> /dev/null; then
        print_warning "Docker is not running. Please start Docker first."
        return 1
    fi
    
    print_success "Docker is installed and running"
    return 0
}

# Install dependencies
install_dependencies() {
    print_status "Installing Node.js dependencies..."
    npm install
    print_success "Dependencies installed successfully"
}

# Setup environment file
setup_env() {
    if [ ! -f ".env" ]; then
        print_status "Creating .env file from .env.example..."
        cp .env.example .env
        print_success ".env file created"
        print_warning "Please review and update the .env file with your specific configuration"
    else
        print_warning ".env file already exists. Skipping creation."
    fi
}

# Start Docker services
start_docker_services() {
    if check_docker; then
        print_status "Starting MySQL and Redis with Docker Compose..."
        docker-compose up -d mysql redis
        
        print_status "Waiting for services to be ready..."
        sleep 10
        
        # Check if MySQL is ready
        print_status "Checking MySQL connection..."
        for i in {1..30}; do
            if docker-compose exec -T mysql mysqladmin ping -h localhost --silent; then
                print_success "MySQL is ready"
                break
            fi
            if [ $i -eq 30 ]; then
                print_error "MySQL failed to start after 30 attempts"
                exit 1
            fi
            sleep 2
        done
        
        # Check if Redis is ready
        print_status "Checking Redis connection..."
        for i in {1..15}; do
            if docker-compose exec -T redis redis-cli ping | grep -q PONG; then
                print_success "Redis is ready"
                break
            fi
            if [ $i -eq 15 ]; then
                print_error "Redis failed to start after 15 attempts"
                exit 1
            fi
            sleep 2
        done
        
        return 0
    else
        print_warning "Skipping Docker services setup"
        return 1
    fi
}

# Setup database
setup_database() {
    print_status "Generating Prisma client..."
    npx prisma generate
    print_success "Prisma client generated"
    
    print_status "Running database migrations..."
    if npx prisma migrate deploy; then
        print_success "Database migrations completed"
    else
        print_error "Database migrations failed. Please check your database connection."
        exit 1
    fi
    
    # Ask if user wants to seed the database
    echo
    read -p "Do you want to seed the database with initial data? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_status "Seeding database..."
        if npx prisma db seed; then
            print_success "Database seeded successfully"
        else
            print_warning "Database seeding failed or no seed script found"
        fi
    fi
}

# Build the application
build_app() {
    print_status "Building the application..."
    npm run build
    print_success "Application built successfully"
}

# Run tests
run_tests() {
    echo
    read -p "Do you want to run the test suite? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_status "Running tests..."
        if npm test; then
            print_success "All tests passed"
        else
            print_warning "Some tests failed. Please review the output above."
        fi
    fi
}

# Main setup function
main() {
    echo
    print_status "Starting development environment setup..."
    echo
    
    # Check prerequisites
    check_node
    check_npm
    
    # Setup steps
    install_dependencies
    setup_env
    
    # Start services if Docker is available
    if start_docker_services; then
        setup_database
    else
        print_warning "Please ensure MySQL and Redis are running manually before proceeding with database setup"
        echo
        read -p "Press Enter when your database services are ready, or Ctrl+C to exit..."
        setup_database
    fi
    
    build_app
    run_tests
    
    echo
    print_success "🎉 Development environment setup completed!"
    echo
    echo "Next steps:"
    echo "  1. Review and update your .env file if needed"
    echo "  2. Start the development server: npm run start:dev"
    echo "  3. Open http://localhost:3000/docs to view the API documentation"
    echo "  4. Open http://localhost:3000/health to check the health status"
    echo
    echo "Useful commands:"
    echo "  - npm run start:dev    # Start development server"
    echo "  - npm run test         # Run tests"
    echo "  - npm run test:watch   # Run tests in watch mode"
    echo "  - npx prisma studio    # Open Prisma Studio"
    echo "  - docker-compose logs  # View Docker logs"
    echo
}

# Run main function
main "$@"