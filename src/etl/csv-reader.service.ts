import { Injectable, Logger } from '@nestjs/common';
import * as csvParser from 'csv-parser';
import * as fs from 'fs';

export interface CsvRow {
  application_id: string;
  [key: string]: any;
}

@Injectable()
export class CsvReaderService {
  private readonly logger = new Logger(CsvReaderService.name);

  async readCsv(filePath: string): Promise<CsvRow[]> {
    return new Promise((resolve, reject) => {
      const rows: CsvRow[] = [];

      fs.createReadStream(filePath)
        .pipe(csvParser())
        .on('data', (row) => {
          rows.push(row);
        })
        .on('end', () => {
          this.logger.log(
            `Successfully parsed ${rows.length} rows from ${filePath}`,
          );
          resolve(rows);
        })
        .on('error', (error) => {
          this.logger.error(
            `Error parsing CSV file ${filePath}:`,
            error,
          );
          reject(error);
        });
    });
  }

  validateRow(
    row: CsvRow,
    rowNumber: number,
  ): { valid: boolean; error?: string } {
    if (!row.application_id) {
      return {
        valid: false,
        error: `Row ${rowNumber}: Missing required field 'application_id'`,
      };
    }

    return { valid: true };
  }
}
