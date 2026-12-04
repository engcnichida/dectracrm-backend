import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Supplier } from './supplier.entity';

export enum ReceiptType {
  PRO_LABORE = 'PRO_LABORE',
  PJ = 'PJ',
  RESSARCIMENTO = 'RESSARCIMENTO',
  DIARIA = 'DIÁRIA'
}

export enum ReceiptStatus {
  PENDENTE = 'PENDENTE',
  PAGO = 'PAGO',
  CANCELADO = 'CANCELADO',
}

@Entity('receipts')
export class Receipt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, default: 'PRO_LABORE' })
  type: string; // Agora aceita qualquer valor (ex: 'PRO_LABORE', 'PJ', 'COMISSAO', 'OUTRO')

    // ===== NOVOS CAMPOS PARA AUTOMAÇÃO (FASE 1) =====
  
  @Column({ type: 'varchar', length: 30, default: 'ORDINARIA' })
  expenseCategory: string; // ORDINARIA, OPERACIONAL, ADMINISTRATIVA

  @Column({ default: false })
  isRecurring: boolean; // Se é despesa recorrente

  @Column({ nullable: true })
  recurrenceDay: number; // Dia do mês para repetição (1-28)

  @Column({ nullable: true })
  contractId: string; // Vínculo com contrato (para OPERACIONAL)

  @Column({ nullable: true })
  recurringParentId: string; // ID da despesa original (para rastrear recorrências)
  
  @Column({ type: 'varchar', length: 30, unique: true })
  receiptNumber: string; // Ex: REC-2026-0001

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ name: 'duedate', type: 'timestamp', nullable: true })
  dueDate: Date;

  @Column({ name: 'receiptdate', type: 'timestamp', nullable: true })
  receiptDate: Date;

  @ManyToOne(() => Supplier, (supplier) => supplier.receipts, { nullable: true })
  supplier?: Supplier;

  @Column({ nullable: true })
  supplierId?: string;
  
  // Dados do recebedor (quem emitiu o recibo)
  @Column({ type: 'varchar', length: 300 })
  issuerName: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  issuerDocument: string; // CPF ou CNPJ

  @Column({ type: 'varchar', length: 300, nullable: true })
  issuerAddress: string;

  // Vinculação (opcional)
  @Column({ type: 'varchar', length: 20, nullable: true })
  linkedEntityType: string; // 'CUSTOMER', 'CONTRACT', 'EMPLOYEE'

  @Column({ type: 'uuid', nullable: true })
  linkedEntityId: string;

  @Column({ type: 'varchar', length: 20, default: ReceiptStatus.PENDENTE })
  status: ReceiptStatus;

  // Comprovantes (caminhos dos arquivos)
  @Column({ type: 'simple-json', nullable: true })
  attachments: string[]; // Array de caminhos de arquivos

  @Column({ type: 'text', nullable: true })
  notes: string; // Observações adicionais

  @Column({ type: 'varchar', length: 100, nullable: true })
  paymentMethod: string; // PIX, TED, BOLETO, DINHEIRO, etc.

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string; // Cidade/UF do local de emissão
  
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}