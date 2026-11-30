import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgendaController } from './agenda.controller';
import { AgendaService } from '../../application/agenda/agenda.service';
import { AgendaEvent } from '../../domain/agenda-event.entity';
import { AgendaContact } from '../../domain/agenda-contact.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgendaEvent, AgendaContact]),
  ],
  controllers: [AgendaController],
  providers: [AgendaService],  // ← Apenas isso, sem GoogleCalendarService
  exports: [AgendaService],
})
export class AgendaModule {}