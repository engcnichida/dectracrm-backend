import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToMany, JoinTable
} from 'typeorm';
import { AgendaContact } from './agenda-contact.entity';

export enum AgendaEventType {
  REUNIAO = 'REUNIAO',
  LIGACAO = 'LIGACAO',
  VISITA = 'VISITA',
  FOLLOW_UP = 'FOLLOW_UP',
  PRAZO = 'PRAZO',
  DEMONSTRACAO = 'DEMONSTRACAO',
  OUTRO = 'OUTRO',
}

export enum AgendaStatus {
  AGENDADO = 'AGENDADO',
  CONFIRMADO = 'CONFIRMADO',
  REALIZADO = 'REALIZADO',
  CANCELADO = 'CANCELADO',
  REMARCADO = 'REMACADO',
}

@Entity('agenda_events')
export class AgendaEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: AgendaEventType, default: AgendaEventType.REUNIAO })
  type: AgendaEventType;

  @Column({ type: 'enum', enum: AgendaStatus, default: AgendaStatus.AGENDADO })
  status: AgendaStatus;

  @Column({ type: 'timestamp' })
  startDate: Date;

  @Column({ type: 'timestamp' })
  endDate: Date;

  @Column({ default: false })
  allDay: boolean;

  @Column({ nullable: true })
  location: string;

  @Column({ nullable: true })
  meetingLink: string;

  @Column({ nullable: true })
  userId: string;

  @ManyToMany(() => AgendaContact, { eager: true, cascade: true })
  @JoinTable({ name: 'agenda_event_contacts' })
  contacts: AgendaContact[];

  @Column({ nullable: true })
  reminderMinutes: number;

  @Column({ default: false })
  notified: boolean; // Se o lembrete já foi enviado

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}