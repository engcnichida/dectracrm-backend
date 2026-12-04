import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutomationService } from './automation.service';
import { Receipt } from '../../domain/receipt.entity';
import { Receivable } from '../../domain/receivable.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Receipt, Receivable]),
  ],
  providers: [AutomationService],
  exports: [AutomationService],
})
export class AutomationModule {}