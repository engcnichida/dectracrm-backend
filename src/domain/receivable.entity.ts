import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Contract } from './contract.entity';

export enum ReceivableStatus {
  PENDENTE = 'PENDENTE',
  RECEBIDO = 'RECEBIDO',
  ATRASADO = 'ATRASADO',
  CANCELADO = 'CANCELADO',
}

@Entity('receivables')
export class Receivable {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  contractId: string; // Vínculo direto com contrato

  @ManyToOne(() => Contract, { nullable: true })
  @JoinColumn({ name: 'contractId' })
  contract: Contract;
 
  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  paidAmount: number;

  @Column({ type: 'date' })
  dueDate: Date;

  @Column({ nullable: true })
  category: string; // Ex: "Serviços", "Produtos", "Consultoria"

  @Column({ nullable: true })
  type: string; // Ex: "RECEITA_OPERACIONAL", "RECEITA_FINANCEIRA"

  @Column({ type: 'date', nullable: true })
  paidAt: Date;

  @Column({ type: 'enum', enum: ReceivableStatus, default: ReceivableStatus.PENDENTE })
  status: ReceivableStatus;

    // ===== NOVOS CAMPOS PARA AUTOMAÇÃO (FASE 1) =====
  
  @Column({ nullable: true })
  originId: string; // ID do contrato/kanban/lead de origem

  @Column({ type: 'varchar', length: 30, nullable: true })
  originType: string; // 'CONTRACT', 'KANBAN', 'MANUAL'

  @Column({ default: false })
  needsAttention: boolean; // Flag para alertas (5 dias antes do vencimento)

  @Column({ type: 'text', nullable: true })
  notes: string; // Observações sobre o recebimento

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}