import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../kernel/authorization/require-permission.decorator';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { ListInvoicesDto } from './dto/list-invoices.dto';
import { RequiresPlan } from '../../kernel/plans/plan-feature.decorator';
import { Audited } from '../../kernel/audit/audited.decorator';

type Principal = { orgId?: string };

@UseGuards(JwtAuthGuard)
@RequiresPlan('business')
@Controller('business/invoices')
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get()
  @RequirePermission('business-operations:invoice:read')
  list(@CurrentUser() user: Principal, @Query() query: ListInvoicesDto) {
    return this.invoices.list(user.orgId!, query);
  }

  @Get(':id')
  @RequirePermission('business-operations:invoice:read')
  findOne(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.findOne(id, user.orgId!);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  create(@CurrentUser() user: Principal, @Body() dto: CreateInvoiceDto) {
    return this.invoices.create(user.orgId!, dto);
  }

  @Post('from-quotation/:quotationId')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  fromQuotation(@CurrentUser() user: Principal, @Param('quotationId') quotationId: string) {
    return this.invoices.fromQuotation(quotationId, user.orgId!);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  update(@CurrentUser() user: Principal, @Param('id') id: string, @Body() dto: UpdateInvoiceDto) {
    return this.invoices.update(id, user.orgId!, dto);
  }

  @Get(':id/preview')
  @RequirePermission('business-operations:invoice:read')
  preview(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.preview(id, user.orgId!);
  }

  @Get(':id/pdf')
  @RequirePermission('business-operations:invoice:read')
  async pdf(@CurrentUser() user: Principal, @Param('id') id: string, @Res() res: Response) {
    const { fileName, buffer } = await this.invoices.toPdf(id, user.orgId!);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.send(buffer);
  }

  @Post(':id/send')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  @Audited('invoice.send', { targetType: 'invoice' })
  send(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.send(id, user.orgId!);
  }

  @Post(':id/issue')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:issue')
  @Audited('invoice.issue', { targetType: 'invoice' })
  issue(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.issue(id, user.orgId!);
  }

  @Post(':id/cancel')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  @Audited('invoice.cancel', { targetType: 'invoice' })
  cancel(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.cancel(id, user.orgId!);
  }

  @Post(':id/duplicate')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  duplicate(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.duplicate(id, user.orgId!);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  @Audited('invoice.delete', { targetType: 'invoice' })
  remove(@CurrentUser() user: Principal, @Param('id') id: string) {
    return this.invoices.remove(id, user.orgId!);
  }
}
