import {
  BadRequestException, 
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Res,
  UseInterceptors,
  UploadedFiles,
  UseGuards,
  HttpCode, 
  HttpStatus,
  Req  // ✅ CORRIGIDO: 'Req' com R maiúsculo
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ReceiptsService } from '../../application/receipts/receipts.service';
import { Response } from 'express';
import { JwtAuthGuard } from '../../application/auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../domain/user.entity';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('receipts')
@UseGuards(JwtAuthGuard, RolesGuard)
// ✅ CORREÇÃO DE SEGURANÇA: Aplicado no nível da CLASSE. 
// Agora TODOS os métodos abaixo exigem ser FINANCEIRO, GERENTE ou ADMIN.
@Roles(UserRole.FINANCEIRO, UserRole.GERENTE, UserRole.ADMIN)
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('attachments', 5, {
    dest: './uploads/receipts',
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB por arquivo
  }))
  @HttpCode(HttpStatus.CREATED)
  async createReceipt(
    @Req() req: any,
    @Body() data: any,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    // Parsear JSON fields (porque multipart não envia JSON direto)
    if (data.attachments && typeof data.attachments === 'string') {
      try {
        data.attachments = JSON.parse(data.attachments);
      } catch {}
    }

    return this.receiptsService.createReceipt(data, files);
  }

  @Get()
  findAll(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.receiptsService.findAll({ type, status, startDate, endDate });
  }

  @Get('metrics')
  getMetrics() {
    return this.receiptsService.getReceiptMetrics();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.receiptsService.findOne(id);
  }

  @Put(':id')
  @UseInterceptors(FilesInterceptor('attachments', 10, { limits: { fileSize: 2 * 1024 * 1024 } }))
  updateReceipt(
    @Param('id') id: string,
    @Body() data: any,
    @UploadedFiles() files: any[],
  ) {
    return this.receiptsService.updateReceipt(id, data, files);
  }

  @Delete(':id')
  deleteReceipt(@Param('id') id: string) {
    return this.receiptsService.deleteReceipt(id);
  }

  @Delete(':id/attachments/:index')
  removeAttachment(
    @Param('id') id: string,
    @Param('index') index: string,
  ) {
    return this.receiptsService.removeAttachment(id, parseInt(index));
  }

  @Get('last-from-supplier/:supplierId')
  findLastFromSupplier(@Param('supplierId') supplierId: string) {
    return this.receiptsService.findLastFromSupplier(supplierId);
  }
  
  @Get(':id/pdf')
  async downloadPdf(@Param('id') id: string, @Res() res: Response) {
    const receipt = await this.receiptsService.findOne(id);
    const pdfBuffer = await this.receiptsService.generatePdf(id);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${receipt.receiptNumber}.pdf"`,
    });
    res.send(pdfBuffer);
  }

  @Get(':id/pdf/preview')
  async previewPdf(@Param('id') id: string, @Res() res: Response) {
    const receipt = await this.receiptsService.findOne(id);
    const pdfBuffer = await this.receiptsService.generatePdf(id);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${receipt.receiptNumber}.pdf"`,
    });
    res.send(pdfBuffer);
  }
}