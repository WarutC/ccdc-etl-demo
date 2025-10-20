# ETL Service Guide

This guide explains how to use the NestJS ETL demo service for processing CSV files.

## Overview

The ETL (Extract, Transform, Load) service:
- **Extracts** application data from CSV files
- **Transforms** data by enriching it with API responses
- **Loads** processed results into PostgreSQL database

## Architecture

### Components

1. **File Watcher** - Monitors `data/input/` for new CSV files
2. **CSV Reader** - Parses CSV files and validates data
3. **Job Processor** - Fetches data from mock API and transforms it
4. **Scheduler** - Runs periodic scans every 5 minutes
5. **Database** - Stores jobs, applications, processing results, and audit logs

### Database Schema

- **jobs** - CSV file processing metadata
- **applications** - Raw application data from CSV
- **processing_results** - Enriched data after API calls
- **audit_logs** - Complete processing history

## Quick Start

### Using Docker Compose (Recommended)

```bash
# Start all services (PostgreSQL, Redis, Mock API, Core)
docker-compose up

# Or run in detached mode
docker-compose up -d

# View logs
docker-compose logs -f core

# Stop services
docker-compose down
```

### Local Development

```bash
# Install dependencies
pnpm install

# Start PostgreSQL and Redis (via Docker)
docker-compose up postgres redis mock-api

# Run migrations
pnpm migration:run

# Start the application
pnpm start:dev
```

## Processing CSV Files

### CSV Format

Your CSV file must include an `application_id` column:

```csv
application_id,bonus_points,penalty_points,notes
APP001,10,0,Excellent candidate
APP002,5,3,Good candidate
```

### Adding Files to Process

**Option 1: Drop files in the input directory**
```bash
cp your-file.csv data/input/
```

The file watcher will automatically detect and process new files.

**Option 2: Let the scheduler scan**

The scheduler runs every 5 minutes and processes any CSV files in `data/input/`.

### File Lifecycle

1. New CSV file placed in `data/input/`
2. File is detected and processing begins
3. Each row is validated and saved to database
4. API is called for each application_id
5. Data is transformed and stored
6. **Success**: File moved to `data/processed/{timestamp}/`
7. **Failure**: File moved to `data/failed/`

## Mock API

The mock API runs on port 3001 and provides sample application data.

### Available Applications

- APP001 - APP005 (see `mock-api/db.json`)

### API Endpoint

```bash
# Get application data
curl http://localhost:3001/applications/APP001
```

### Response Format

```json
{
  "applicationId": "APP001",
  "status": "approved",
  "applicantName": "John Doe",
  "email": "john.doe@example.com",
  "score": 85,
  "metadata": {
    "department": "Engineering",
    "yearsOfExperience": 5
  }
}
```

## Data Transformation

The service performs these transformations:

1. **Score Calculation**: Base score from API +/- bonus/penalty points from CSV
2. **Metadata Enrichment**: Combines CSV fields with API metadata
3. **Timestamp**: Adds processing timestamp

Example transformation:

**CSV Input:**
```
application_id: APP001
bonus_points: 10
penalty_points: 0
```

**API Response:**
```
score: 85
```

**Result:**
```
calculatedScore: 95 (85 + 10 - 0)
```

## Resetting for Testing

### Clean Database
```bash
# Drop all tables and recreate schema
pnpm db:clean
```

### Clean CSV Files
```bash
# Remove all processed and failed CSV files
pnpm data:clean
```

### Clean Everything
```bash
# Clean both database and CSV files
pnpm clean

# Then restart the application to recreate tables
pnpm start:dev
```

## Monitoring

### Check Job Status

Query the database:

```sql
-- View all jobs
SELECT * FROM jobs;

-- View processing results
SELECT * FROM processing_results;

-- View audit trail
SELECT * FROM audit_logs ORDER BY created_at DESC;
```

### API Health Check

```bash
curl http://localhost:3000/api/v1/ping
```

## Troubleshooting

### File not processing

1. Check file is in `data/input/`
2. Check file has `.csv` extension
3. Check logs: `docker-compose logs -f core`
4. Verify file hasn't been processed (check database)

### API call failures

1. Ensure mock-api service is running
2. Check `MOCK_API_URL` environment variable
3. Verify application_id exists in mock-api/db.json

### Database connection issues

1. Ensure PostgreSQL container is running
2. Check database credentials in environment config
3. Run migrations: `pnpm migration:run`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | HTTP server port | 3000 |
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_DATABASE` | Database name | ccdc |
| `MOCK_API_URL` | Mock API base URL | http://localhost:3001 |
| `DATA_DIR` | Data directory path | ./data |

## Example Workflow

```bash
# 1. Start services
docker-compose up -d

# 2. Wait for services to be healthy
docker-compose ps

# 3. Copy sample CSV
cp data/sample.csv data/input/test-job.csv

# 4. Watch logs
docker-compose logs -f core

# 5. Check results in database
docker-compose exec postgres psql -U postgres -d ccdc -c "SELECT * FROM jobs;"

# 6. Verify file was archived
ls data/processed/
```

## Adding More Mock Data

Edit `mock-api/db.json` to add more applications:

```json
{
  "applications": [
    {
      "id": "APP006",
      "applicationId": "APP006",
      "status": "pending",
      "applicantName": "New Applicant",
      "email": "new@example.com",
      "score": 75,
      "metadata": {}
    }
  ]
}
```

Restart the mock-api service:
```bash
docker-compose restart mock-api
```
