import { HttpException, HttpStatus } from '@nestjs/common';
import { AiService } from './ai.service';
import { CompanyService } from '../company/company.service';
import { ClientsService } from '../clients/clients.service';
import { InvoicesService } from '../invoices/invoices.service';
import { OrgAiService } from '../../kernel/ai/org-ai.service';

/** `reply` = what the org's AI answers; an Error = the provider failing or AI being off. */
function make(reply: string | Error = '{}', available = true) {
  const company = { getForOrg: async () => ({ legalName: 'Grovyn', state: 'KA', country: 'India', gstin: '29ABCDE1234F1Z5' }) } as unknown as CompanyService;
  const clients = {
    findOne: async (id: string) => ({ id, name: 'Acme', companyName: 'Acme Pvt', gstin: '29XXX', billingState: 'KA', billingCountry: 'India' }),
  } as unknown as ClientsService;
  const created: unknown[] = [];
  const invoices = {
    create: async (_org: string, dto: unknown) => {
      created.push(dto);
      return { id: 'inv1', status: 'DRAFT', ...(dto as object) };
    },
  } as unknown as InvoicesService;
  const ai = {
    isAvailable: jest.fn(async () => available),
    complete: jest.fn(async () => {
      if (reply instanceof Error) throw reply;
      return reply;
    }),
  };
  const svc = new AiService(company, clients, invoices, ai as unknown as OrgAiService);
  return { svc, invoices, created, ai };
}

const unavailable = () => new HttpException('AI is not set up', HttpStatus.SERVICE_UNAVAILABLE);

describe('AiService (invoice drafting)', () => {
  it("reports the org's AI availability and refuses to generate without it", async () => {
    const { svc, ai } = make(unavailable(), false);
    await expect(svc.isConfigured('org1')).resolves.toBe(false);
    expect(ai.isAvailable).toHaveBeenCalledWith('org1');
    await expect(svc.generateInvoiceDraft('org1', { clientId: 'c1', prompt: 'x' })).rejects.toMatchObject({ status: 503 });
  });

  it('parses model JSON into a normalised draft and persists it', async () => {
    const { svc, created, ai } = make(
      '```json\n{ "invoiceType": "Tax Invoice", "dueDate": "2026-08-01", "projectName": "Website", ' +
        '"items": [{ "name": "Design", "description": "Landing page", "quantity": 2, "unitPrice": 500, "taxRate": 18 }], ' +
        '"discountPercentage": 10, "notes": "Rush job", "confidence": 0.9 }\n```',
    );
    const res = await svc.generateInvoiceDraft('org1', { clientId: 'c1', prompt: 'invoice acme' });

    expect(ai.complete).toHaveBeenCalledWith('org1', expect.objectContaining({ user: expect.stringContaining('invoice acme') }));
    expect(res.confidence).toBe(0.9);
    expect(res.invoice).toBeDefined();
    const draft = created[0] as { clientId: string; invoiceType: string; dueDate?: string; lines: { description: string; quantity: number; unitPrice: number; discount?: number; taxes: { rate: number }[] }[] };
    expect(draft.clientId).toBe('c1');
    expect(draft.invoiceType).toBe('TAX');
    expect(draft.dueDate).toBe('2026-08-01');
    expect(draft.lines).toHaveLength(1);
    expect(draft.lines[0].description).toBe('Design - Landing page');
    expect(draft.lines[0].quantity).toBe(2);
    expect(draft.lines[0].discount).toBe(10);
    expect(draft.lines[0].taxes[0].rate).toBe(18);
  });

  it('does not persist when persist=false', async () => {
    const { svc, created } = make('{ "invoiceType": "Standard Invoice", "items": [{ "name": "Item", "quantity": 1, "unitPrice": 100, "taxRate": 0 }], "confidence": 0.7 }');
    const res = await svc.generateInvoiceDraft('org1', { clientId: 'c1', prompt: 'x', persist: false });
    expect(created).toHaveLength(0);
    expect(res.invoice).toBeUndefined();
    expect(res.draft.invoiceType).toBe('STANDARD');
    expect(res.draft.lines[0].taxes).toHaveLength(0);
  });

  it('rejects a response with no JSON object', async () => {
    const { svc } = make('Sorry, I cannot help with that.');
    await expect(svc.generateInvoiceDraft('org1', { clientId: 'c1', prompt: 'x' })).rejects.toThrow();
  });

  it('surfaces upstream provider errors', async () => {
    const { svc } = make(unavailable());
    await expect(svc.generateInvoiceDraft('org1', { clientId: 'c1', prompt: 'x' })).rejects.toMatchObject({ status: 503 });
  });
});
