# CCDC ETL Demo

A demonstration of a well-structured ETL (Extract, Transform, Load) service built with NestJS and TypeScript.

## Overview

This project showcases best practices for building an ETL pipeline in NestJS:

- **Extract**: Monitors and parses CSV files from a watch directory
- **Transform**: Enriches data via API calls and applies business logic
- **Load**: Stores processed results in PostgreSQL with complete audit trail

## Features

- Automatic file watching with Chokidar
- Scheduled batch processing via NestJS Scheduler (every 5 minutes)
- TypeORM for database operations with PostgreSQL
- Complete audit logging for all ETL operations
- Graceful error handling and retry logic
- File archiving (processed/failed directories)
- Mock API integration for testing
- Docker Compose setup for local E2E testing

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 8+
- Docker & Docker Compose (for local environment)

### Installation

```bash
# Install dependencies
pnpm install
```

### Running with Docker Compose (Recommended)

```bash
# Start all services (PostgreSQL, Redis, Mock API, Core)
docker-compose up

# The services will be available at:
# - Core API: http://localhost:3000
# - Mock API: http://localhost:3001
# - PostgreSQL: localhost:5432
# - Redis: localhost:6379
```

### Running Locally

```bash
# Start infrastructure services
docker-compose up postgres redis mock-api

# Run migrations
pnpm migration:run

# Start the application
pnpm start:dev
```

## Testing the ETL Pipeline

### 1. Drop a CSV file

```bash
# Copy the sample CSV to the input directory
cp data/sample.csv data/input/test-job.csv
```

### 2. Watch the logs

```bash
# If using Docker
docker-compose logs -f core

# If running locally
# Logs will appear in your terminal
```

### 3. Check the results

```bash
# Connect to PostgreSQL
docker-compose exec postgres psql -U postgres -d ccdc

# Query the results
SELECT * FROM jobs;
SELECT * FROM applications;
SELECT * FROM processing_results;
SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10;
```

### 4. Verify file archiving

```bash
# Check that the file was moved
ls data/processed/
ls data/failed/  # If there were errors
```

## CSV File Format

Your CSV must have an `application_id` column. Additional columns will be stored as metadata.

Example:

```csv
application_id,bonus_points,penalty_points,notes
APP001,10,0,Excellent candidate
APP002,5,3,Good candidate
APP003,15,0,Outstanding performance
```

## Project Structure

```
.
├── src/
│   ├── database/           # TypeORM entities and migrations
│   │   ├── entities/      # Job, Application, ProcessingResult, AuditLog
│   │   ├── migrations/    # Database migrations
│   │   └── data-source.ts # TypeORM data source config
│   ├── etl/               # ETL pipeline logic
│   │   ├── etl.service.ts           # Main orchestrator
│   │   ├── csv-reader.service.ts    # CSV parsing
│   │   ├── file-watcher.service.ts  # File system monitoring
│   │   ├── job-processor.service.ts # Record processing
│   │   └── scheduler.service.ts     # Cron job
│   ├── api-client/        # External API integration
│   │   └── mock-api.service.ts
│   └── shared/            # Common utilities
├── data/
│   ├── input/             # Drop CSV files here
│   ├── processed/         # Successfully processed files
│   └── failed/            # Failed files
├── mock-api/              # json-server mock API
│   └── db.json           # Sample application data
└── config/
    └── env/              # Environment configurations
```

## Database Schema

### jobs
Tracks CSV file processing status and statistics.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| filename | varchar | CSV filename |
| status | enum | pending, processing, completed, failed |
| total_records | int | Total rows in CSV |
| processed_records | int | Successfully processed |
| failed_records | int | Failed to process |

### applications
Raw data extracted from CSV files.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| application_id | varchar | Unique application identifier |
| job_id | uuid | Foreign key to jobs |
| metadata | jsonb | All CSV columns except application_id |
| row_number | int | Line number in CSV |

### processing_results
Enriched and transformed data.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| application_id | uuid | Foreign key to applications |
| status | enum | success, failed, skipped |
| api_response | jsonb | Raw API response |
| transformed_data | jsonb | Final transformed data |
| processing_time_ms | int | Processing duration |

### audit_logs
Complete audit trail of all operations.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| action | enum | Type of action |
| entity_type | varchar | Entity affected |
| entity_id | uuid | Entity ID |
| metadata | jsonb | Additional context |
| message | text | Human-readable message |

## Development

### Scripts

```bash
# Development
pnpm start:dev        # Start with hot reload

# Building
pnpm build            # Build for production

# Testing
pnpm test             # Run unit tests
pnpm test:e2e         # Run E2E tests
pnpm test:cov         # Test coverage

# Code Quality
pnpm lint             # Lint code
pnpm format           # Format code
pnpm format:lint      # Format and lint

# Database
pnpm migration:generate src/database/migrations/MigrationName
pnpm migration:run
pnpm migration:revert
```

### Environment Variables

See `config/env/development.env` for all available variables.

Key variables:
- `MOCK_API_URL` - URL of the mock API
- `DATA_DIR` - Path to data directory
- `DB_*` - Database connection settings

## Customizing Business Logic

### Transformation Logic

Edit `src/api-client/mock-api.service.ts`:

```typescript
transformApplicationData(csvData, apiData) {
  // Add your custom transformation logic here
  return {
    applicationId: apiData.applicationId,
    // ... your transformations
  };
}
```

### Score Calculation

```typescript
private calculateScore(baseScore: number, csvData: any): number {
  // Modify score calculation logic
  let score = baseScore;
  // Add bonuses, penalties, etc.
  return score;
}
```

### Validation Rules

Edit `src/etl/csv-reader.service.ts`:

```typescript
validateRow(row: CsvRow, rowNumber: number) {
  // Add custom validation rules
  if (!row.required_field) {
    return { valid: false, error: 'Missing required field' };
  }
  return { valid: true };
}
```

## Architecture Highlights

### File Watching Strategy
- Uses Chokidar for reliable cross-platform file watching
- Waits for files to stabilize (2 second threshold) before processing
- Prevents duplicate processing by checking database before starting

### Error Handling
- Failed records don't stop entire job processing
- Errors logged to database for debugging
- Failed files archived separately for investigation
- Full audit trail maintained

### Scalability Considerations
- Jobs processed sequentially to prevent resource exhaustion
- Each job processes records in batches
- Database queries optimized with proper indexing
- Could be extended with queue-based processing (Bull, etc.)

## Monitoring & Debugging

### Check Processing Status

```bash
# View job status
docker-compose exec postgres psql -U postgres -d ccdc \
  -c "SELECT id, filename, status, processed_records, failed_records FROM jobs;"

# Check recent audit logs
docker-compose exec postgres psql -U postgres -d ccdc \
  -c "SELECT action, message, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 20;"
```

### Debug Mode

```bash
# Start with debug logging
pnpm start:debug
```

## Troubleshooting

**File not being processed?**
- Ensure file has `.csv` extension
- Check file isn't already processed (query jobs table)
- Verify file watcher is running (check logs)
- Try triggering scheduler manually (wait 5 minutes)

**API call failures?**
- Check mock-api service is running: `docker-compose ps mock-api`
- Verify MOCK_API_URL environment variable
- Ensure application_id exists in mock-api/db.json

**Database errors?**
- Run migrations: `pnpm migration:run`
- Check database connection settings
- Verify PostgreSQL is running: `docker-compose ps postgres`

## Production Deployment

1. Set `NODE_ENV=production`
2. Configure production database credentials
3. Use production-grade API endpoint instead of mock
4. Set appropriate file paths for DATA_DIR
5. Consider using queue system for high-volume processing
6. Set up monitoring and alerting
7. Configure log aggregation

## Future Enhancements

- [ ] Add retry mechanism for failed API calls
- [ ] Implement parallel processing with worker threads
- [ ] Add support for different file formats (Excel, JSON)
- [ ] Create admin dashboard for monitoring
- [ ] Add email notifications for job completion/failure
- [ ] Implement data validation with JSON Schema
- [ ] Add comprehensive E2E tests
- [ ] Support for scheduled FTP/SFTP file retrieval

## Documentation

- `CLAUDE.md` - Technical guide for AI assistants
- `ETL_GUIDE.md` - Detailed ETL usage guide
- `README_ETL.md` - This file

## License

UNLICENSED
