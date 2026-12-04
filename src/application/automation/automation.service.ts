import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, Between } from 'typeorm';
import { Receipt } from '../../domain/receipt.entity';
import { Receivable } from '../../domain/receivable.entity';

@Injectable()
export class AutomationService {
  private readonly logger = new Logger(AutomationService.name);

  constructor(
    @InjectRepository(Receipt)
    private receiptRepo: Repository<Receipt>,
    @InjectRepository(Receivable)
    private receivableRepo: Repository<Receivable>,
  ) {}

  // ===== CRON JOB DIÁRIO: Roda todo dia à meia-noite =====
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleDailyAutomation() {
    this.logger.log('🤖 [Automation] Iniciando automação diária...');
    
    try {
      await this.checkReceivablesAlerts();
      await this.generateRecurringExpenses();
      this.logger.log('✅ [Automation] Automação diária concluída!');
    } catch (error) {
      this.logger.error('❌ [Automation] Erro na automação diária:', error);
    }
  }

  // ===== ALERTAS DE RECEITAS (5 dias úteis antes do vencimento) =====
  private async checkReceivablesAlerts() {
    this.logger.log('🔔 [Automation] Verificando alertas de recebimentos...');

    const today = new Date();
    const fiveBusinessDaysAhead = this.addBusinessDays(today, 5);

    // Buscar recebimentos pendentes que vencem nos próximos 5 dias úteis
    const upcomingReceivables = await this.receivableRepo.find({
      where: {
        status: 'PENDENTE',
        dueDate: Between(today, fiveBusinessDaysAhead),
      },
    });

    // Marcar como "precisa de atenção"
    for (const receivable of upcomingReceivables) {
      if (!receivable.needsAttention) {
        receivable.needsAttention = true;
        await this.receivableRepo.save(receivable);
        this.logger.log(`🔔 Alerta: Recebimento ${receivable.id} vence em breve`);
      }
    }

    this.logger.log(`✅ ${upcomingReceivables.length} recebimentos marcados para atenção`);
  }

  // ===== GERAR DESPESAS RECORRENTES =====
  private async generateRecurringExpenses() {
    this.logger.log('🔄 [Automation] Verificando despesas recorrentes...');

    const today = new Date();
    const currentDay = today.getDate();

    // Buscar despesas recorrentes que devem ser geradas hoje
    const recurringExpenses = await this.receiptRepo.find({
      where: {
        isRecurring: true,
        recurrenceDay: currentDay,
      },
    });

    let generated = 0;

    for (const expense of recurringExpenses) {
      // Verificar se já existe uma despesa para este mês (evitar duplicação)
      const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, expense.recurrenceDay);
      
      const existingExpense = await this.receiptRepo.findOne({
        where: {
          recurringParentId: expense.id,
          receiptDate: Between(
            new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1),
            new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0)
          ),
        },
      });

      // Se não existe, clonar para o próximo mês
      if (!existingExpense) {
        const newExpense = this.receiptRepo.create({
          description: expense.description,
          amount: expense.amount,
          type: expense.type,
          expenseCategory: expense.expenseCategory,
          supplierId: expense.supplierId,
          contractId: expense.contractId,
          city: expense.city,
          status: 'PENDENTE',
          receiptDate: nextMonth,
          dueDate: nextMonth,
          isRecurring: false, // A cópia não é recorrente (só a original)
          recurringParentId: expense.id,
          issuerName: expense.issuerName,
          issuerDocument: expense.issuerDocument,
          paymentMethod: expense.paymentMethod,
        });

        await this.receiptRepo.save(newExpense);
        generated++;
        this.logger.log(`✅ Despesa recorrente gerada: ${newExpense.description}`);
      }
    }

    this.logger.log(`✅ ${generated} despesas recorrentes geradas para o próximo mês`);
  }

  // ===== HELPER: Adicionar dias úteis =====
  private addBusinessDays(date: Date, days: number): Date {
    const result = new Date(date);
    let addedDays = 0;

    while (addedDays < days) {
      result.setDate(result.getDate() + 1);
      const dayOfWeek = result.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Ignorar sábado (6) e domingo (0)
        addedDays++;
      }
    }

    return result;
  }

  // ===== MÉTODO PÚBLICO: Confirmar recebimento =====
  async confirmReceivable(id: string) {
    const receivable = await this.receivableRepo.findOne({ where: { id } });
    if (!receivable) throw new Error('Recebimento não encontrado');

    receivable.status = 'RECEBIDO';
    receivable.needsAttention = false;
    receivable.notes = (receivable.notes || '') + `\n[${new Date().toISOString()}] Confirmado como recebido`;

    return this.receivableRepo.save(receivable);
  }

  // ===== MÉTODO PÚBLICO: Confirmar pagamento de despesa =====
  async confirmExpensePayment(id: string) {
    const receipt = await this.receiptRepo.findOne({ where: { id } });
    if (!receipt) throw new Error('Despesa não encontrada');

    receipt.status = 'PAGO';
    receipt.notes = (receipt.notes || '') + `\n[${new Date().toISOString()}] Pagamento confirmado`;

    return this.receiptRepo.save(receipt);
  }

  // ===== MÉTODO PÚBLICO: Obter métricas de automação =====
  async getAutomationMetrics() {
    const today = new Date();
    const fiveBusinessDaysAhead = this.addBusinessDays(today, 5);

    const [
      upcomingReceivables,
      recurringExpensesThisMonth,
      needsAttentionReceivables,
    ] = await Promise.all([
      this.receivableRepo.count({
        where: {
          status: 'PENDENTE',
          dueDate: Between(today, fiveBusinessDaysAhead),
        },
      }),
      this.receiptRepo.count({
        where: { isRecurring: true },
      }),
      this.receivableRepo.count({
        where: { needsAttention: true, status: 'PENDENTE' },
      }),
    ]);

    return {
      upcomingReceivables,
      recurringExpensesThisMonth,
      needsAttentionReceivables,
    };
  }
}