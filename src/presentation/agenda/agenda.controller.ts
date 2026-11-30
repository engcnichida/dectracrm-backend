import {
  Controller, Get, Patch, Post, Put, Delete, Body, Param, Query,
  Req, HttpCode, HttpStatus
} from '@nestjs/common';
import { AgendaService } from '../../application/agenda/agenda.service';
import { AgendaEvent, AgendaStatus, AgendaEventType } from '../../domain/agenda-event.entity';
import { AgendaContact, ContactType } from '../../domain/agenda-contact.entity';

@Controller('api/v1/agenda')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  // ===== EVENTOS =====

  @Post('events')
  @HttpCode(HttpStatus.CREATED)
  async createEvent(@Req() req: any, @Body() data: Partial<AgendaEvent>) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.createEvent(userId, data);
  }

  @Get('events')
  async getEvents(
    @Req() req: any,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.getEvents(userId, start, end, type, status);
  }

  @Get('events/:id')
  async getEventById(@Req() req: any, @Param('id') id: string) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.getEventById(userId, id);
  }

  @Put('events/:id')
  async updateEvent(
    @Req() req: any, @Param('id') id: string, @Body() data: Partial<AgendaEvent>
  ) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.updateEvent(userId, id, data);
  }

  @Delete('events/:id')
  async deleteEvent(@Req() req: any, @Param('id') id: string) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    await this.agendaService.deleteEvent(userId, id);
    return { message: 'Evento excluído com sucesso' };
  }

  @Patch('events/:id/status')
  async changeStatus(
    @Req() req: any, @Param('id') id: string, @Body('status') status: AgendaStatus
  ) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.changeStatus(userId, id, status);
  }

  @Get('events/upcoming')
  async getUpcoming(@Req() req: any, @Query('days') days?: string) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.getUpcomingEvents(userId, parseInt(days || '7'));
  }

  @Get('events/today')
  async getToday(@Req() req: any) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.getTodayEvents(userId);
  }

  @Get('events/overdue')
  async getOverdue(@Req() req: any) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.getOverdueEvents(userId);
  }

  // ===== CONTATOS =====

  @Post('contacts')
  @HttpCode(HttpStatus.CREATED)
  async createContact(@Body() data: Partial<AgendaContact>) {
    return this.agendaService.createContact(data);
  }

  @Get('contacts')
  async getContacts(
    @Query('type') type?: ContactType,
    @Query('search') search?: string,
  ) {
    return this.agendaService.getContacts(type, search);
  }

  @Get('contacts/:id')
  async getContactById(@Param('id') id: string) {
    return this.agendaService.getContactById(id);
  }

  @Put('contacts/:id')
  async updateContact(@Param('id') id: string, @Body() data: Partial<AgendaContact>) {
    return this.agendaService.updateContact(id, data);
  }

  @Delete('contacts/:id')
  async deleteContact(@Param('id') id: string) {
    await this.agendaService.deleteContact(id);
    return { message: 'Contato excluído com sucesso' };
  }

  // ===== MÉTRICAS =====

  @Get('metrics')
  async getMetrics(@Req() req: any) {
    const userId = req.user?.id || req.user?.sub || 'default-user';
    return this.agendaService.getAgendaMetrics(userId);
  }
}