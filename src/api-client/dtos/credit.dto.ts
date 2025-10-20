import { IsNumber, IsString } from 'class-validator';

export class CreditDto {
  @IsString()
  applicationId: string;

  @IsNumber()
  creditScore: number;

  @IsString()
  rating: string;

  @IsNumber()
  debtToIncomeRatio: number;

  @IsNumber()
  outstandingDebts: number;

  @IsString()
  paymentHistory: string;

  @IsNumber()
  bankruptcies: number;
}
