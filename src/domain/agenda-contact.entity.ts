import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum ContactType {
  CLIENTE = 'CLIENTE',
  FORNECEDOR = 'FORNECEDOR',
  INTERNO = 'INTERNO',
  PARCEIRO = 'PARCEIRO',
  OUTRO = 'OUTRO',
}

@Entity('agenda_contacts')
export class AgendaContact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: ContactType })
  type: ContactType;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  company: string;

  @Column({ nullable: true })
  role: string; // Cargo/função

  @Column({ nullable: true })
  customerId: string; // Link com Customer

  @Column({ nullable: true })
  supplierId: string; // Link com Supplier

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}