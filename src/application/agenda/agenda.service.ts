import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { AgendaEvent, AgendaStatus, AgendaEventType } from '../../domain/agenda-event.entity';
import { AgendaContact, ContactType } from '../../domain/agenda-contact.entity';

@Injectable()
export class AgendaService {
  private readonly logger = new Logger(AgendaService.name);

  constructor(
    @InjectRepository(AgendaEvent)
    private eventRepo: Repository<AgendaEvent>,
    @InjectRepository(AgendaContact)
    private contactRepo: Repository<AgendaContact>,
  ) {}

  // ===== EVENTOS =====

  async createEvent(userId: string, data: Partial<AgendaEvent>) {
    if (new Date(data.startDate) >= new Date(data.endDate)) {
      throw new BadRequestException('Data de início deve ser anterior à data de fim');
    }

    const event = this.eventRepo.create({
      ...data,
      userId,
      contacts: data.contacts || [],
    });

    const saved = await this.eventRepo.save(event);
    this.logger.log(`Evento criado: ${saved.title} (${saved.id})`);
    return saved;
  }

  async updateEvent(userId: string, id: string, data: Partial<AgendaEvent>) {
    const event = await this.eventRepo.findOne({
      where: { id, userId },
      relations: ['contacts'],
    });
    if (!event) throw new NotFoundException('Evento não encontrado');

    if (data.startDate && data.endDate) {
      if (new Date(data.startDate) >= new Date(data.endDate)) {
        throw new BadRequestException('Data de início deve ser anterior à data de fim');
      }
    }

    Object.assign(event, data);
    return this.eventRepo.save(event);
  }

  async deleteEvent(userId: string, id: string) {
    const event = await this.eventRepo.findOne({ where: { id, userId } });
    if (!event) throw new NotFoundException('Evento não encontrado');
    await this.eventRepo.remove(event);
  }

  async getEvents(userId: string, start?: string, end?: string, type?: string, status?: string) {
    const where: any = { userId };

    if (start && end) {
      where.startDate = Between(new Date(start), new Date(end));
    }
    if (type) where.type = type;
    if (status) where.status = status;

    return this.eventRepo.find({
      where,
      relations: ['contacts'],
      order: { startDate: 'ASC' },
    });
  }

  async getEventById(userId: string, id: string) {
    const event = await this.eventRepo.findOne({
      where: { id, userId },
      relations: ['contacts'],
    });
    if (!event) throw new NotFoundException('Evento não encontrado');
    return event;
  }

  async getUpcomingEvents(userId: string, days = 7) {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + days);

    return this.eventRepo.find({
      where: {
        userId,
        startDate: Between(start, end),
        status: AgendaStatus.AGENDADO,
      },
      relations: ['contacts'],
      order: { startDate: 'ASC' },
      take: 20,
    });
  }

  async getTodayEvents(userId: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    return this.eventRepo.find({
      where: {
        userId,
        startDate: Between(start, end),
      },
      relations: ['contacts'],
      order: { startDate: 'ASC' },
    });
  }

  async getOverdueEvents(userId: string) {
    return this.eventRepo.find({
      where: {
        userId,
        startDate: LessThanOrEqual(new Date()),
        status: AgendaStatus.AGENDADO,
      },
      relations: ['contacts'],
      order: { startDate: 'ASC' },
    });
  }

  async changeStatus(userId: string, id: string, status: AgendaStatus) {
    const event = await this.eventRepo.findOne({ where: { id, userId } });
    if (!event) throw new NotFoundException('Evento não encontrado');
    event.status = status;
    return this.eventRepo.save(event);
  }

  // ===== CONTATOS =====

  async createContact(data: Partial<AgendaContact>) {
    return this.contactRepo.save(this.contactRepo.create(data));
  }

  async getContacts(type?: ContactType, search?: string) {
    const where: any = { active: true };
    if (type) where.type = type;
    if (search) where.name = { like: `%${search}%` };
    return this.contactRepo.find({ where, order: { name: 'ASC' } });
  }

  async getContactById(id: string) {
    const contact = await this.contactRepo.findOne({ where: { id } });
    if (!contact) throw new NotFoundException('Contato não encontrado');
    return contact;
  }

  async updateContact(id: string, data: Partial<AgendaContact>) {
    const contact = await this.contactRepo.findOne({ where: { id } });
    if (!contact) throw new NotFoundException('Contato não encontrado');
    Object.assign(contact, data);
    return this.contactRepo.save(contact);
  }

  async deleteContact(id: string) {
    const contact = await this.contactRepo.findOne({ where: { id } });
    if (!contact) throw new NotFoundException('Contato não encontrado');
    contact.active = false; // Soft delete
    return this.contactRepo.save(contact);
  }

  // ===== MÉTRICAS / DASHBOARD =====

  async getAgendaMetrics(userId: string) {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));
    const endOfWeek = new Date();
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    const [todayEvents, weekEvents, totalContacts, overdueEvents] = await Promise.all([
      this.eventRepo.count({
        where: { userId, startDate: Between(startOfDay, endOfDay) },
      }),
      this.eventRepo.count({
        where: {
          userId,
          startDate: Between(new Date(), endOfWeek),
          status: AgendaStatus.AGENDADO,
        },
      }),
      this.contactRepo.count({ where: { active: true } }),
      this.eventRepo.count({
        where: {
          userId,
          startDate: LessThanOrEqual(new Date()),
          status: AgendaStatus.AGENDADO,
        },
      }),
    ]);

    return {
      todayEvents,
      weekEvents,
      totalContacts,
      overdueEvents,
    };
  }
}