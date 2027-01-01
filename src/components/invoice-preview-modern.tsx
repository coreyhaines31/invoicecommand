'use client'

import { useInvoiceStore } from '@/stores/invoice-store'
import { formatDateOnly } from '@/lib/date-only'
import { hasLineItemContent } from '@/lib/invoice-totals'
import { Separator } from '@/components/ui/separator'

export function InvoicePreviewModern() {
  const invoice = useInvoiceStore()
  const items = invoice.items.filter(hasLineItemContent)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: invoice.currency,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return formatDateOnly(dateString, 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="bg-white text-black p-4 sm:p-8 rounded-lg border border-t-4 border-t-primary min-h-[min(125vw,800px)] max-w-2xl mx-auto wrap-anywhere [--foreground:#0f172a] [--muted-foreground:#526277] [--primary:#15803d] [--border:#e2e8f0]">
      {/* Header */}
      <div className="flex justify-between items-start gap-2 mb-6 border-b pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-3xl font-bold text-primary mb-2">
              {invoice.documentType === 'estimate' ? 'ESTIMATE' : 'INVOICE'}
            </h2>
          </div>
          <div className="text-muted-foreground">
            <div className="font-mono text-sm">#{invoice.invoiceNumber}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xl sm:text-2xl font-bold text-primary mb-1">
            {formatCurrency(invoice.total)}
          </div>
          <div className="text-sm text-muted-foreground">
            {invoice.documentType === 'estimate'
              ? `Valid Until: ${formatDate(invoice.expirationDate || invoice.dueDate)}`
              : `Due: ${formatDate(invoice.dueDate)}`
            }
          </div>
        </div>
      </div>

      {/* Sender & Recipient */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* From */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            From
          </h3>

          {/* Logo */}
          {invoice.senderLogo && (
            <div className="mb-4">
              <img
                src={invoice.senderLogo}
                alt="Company logo"
                className="max-h-16 max-w-32 object-contain"
              />
            </div>
          )}

          <div className="space-y-1">
            <div className="font-semibold text-foreground">
              {invoice.senderName || 'Your Business Name'}
            </div>
            {invoice.senderEmail && (
              <div className="text-sm text-muted-foreground">{invoice.senderEmail}</div>
            )}
            {invoice.senderAddress && (
              <div className="text-sm text-muted-foreground">{invoice.senderAddress}</div>
            )}
            <div className="text-sm text-muted-foreground">
              {[invoice.senderCity, invoice.senderState, invoice.senderZip]
                .filter(Boolean)
                .join(', ')}
            </div>
            {invoice.senderPhone && (
              <div className="text-sm text-muted-foreground">{invoice.senderPhone}</div>
            )}
          </div>
        </div>

        {/* To */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Bill To
          </h3>
          <div className="space-y-1">
            <div className="font-semibold text-foreground">
              {invoice.clientName || 'Client Name'}
            </div>
            {invoice.clientEmail && (
              <div className="text-sm text-muted-foreground">{invoice.clientEmail}</div>
            )}
            {invoice.clientAddress && (
              <div className="text-sm text-muted-foreground">{invoice.clientAddress}</div>
            )}
            <div className="text-sm text-muted-foreground">
              {[invoice.clientCity, invoice.clientState, invoice.clientZip]
                .filter(Boolean)
                .join(', ')}
            </div>
          </div>
        </div>
      </div>

      {/* Invoice Details */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <div className="text-sm font-semibold text-muted-foreground mb-1">
            {invoice.documentType === 'estimate' ? 'Estimate Date' : 'Invoice Date'}
          </div>
          <div className="text-sm">{formatDate(invoice.invoiceDate)}</div>
        </div>
        {invoice.documentType !== 'estimate' && (
          <div>
            <div className="text-sm font-semibold text-muted-foreground mb-1">Due Date</div>
            <div className="text-sm">{formatDate(invoice.dueDate)}</div>
          </div>
        )}
      </div>

      {/* Line Items */}
      <table className="mb-6 w-full text-right text-xs sm:text-sm tabular-nums [&_th]:p-1.5 [&_td]:p-1.5 sm:[&_td]:py-3">
        <thead className="bg-slate-100 text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">
          <tr>
            <th className="text-left">Description</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr><td colSpan={4} className="border-b text-left text-muted-foreground">Add a line item to see it here.</td></tr>
          )}
          {items.map((item, index) => (
            <tr key={index} className="border-b">
              <td className="text-left">{item.description || 'Description'}</td>
              <td>{item.quantity}</td>
              <td>{formatCurrency(Number(item.price))}</td>
              <td className="font-semibold">{formatCurrency(Number(item.quantity) * Number(item.price))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-8">
        <div className="w-64 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal:</span>
            <span className="font-mono">{formatCurrency(invoice.subtotal)}</span>
          </div>

          {invoice.discountRate > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Discount ({invoice.discountRate}%):
              </span>
              <span className="font-mono text-destructive">
                -{formatCurrency(invoice.discountAmount)}
              </span>
            </div>
          )}

          {invoice.taxRate > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax ({invoice.taxRate}%):</span>
              <span className="font-mono">{formatCurrency(invoice.taxAmount)}</span>
            </div>
          )}

          <Separator />

          <div className="flex justify-between text-lg font-bold">
            <span>Total:</span>
            <span className="font-mono text-primary">{formatCurrency(invoice.total)}</span>
          </div>
        </div>
      </div>

      {/* Notes & Terms */}
      {(invoice.notes || invoice.terms) && (
        <div className="space-y-4">
          <Separator />

          {invoice.notes && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Notes
              </h3>
              <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                {invoice.notes}
              </div>
            </div>
          )}

          {invoice.terms && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Terms & Conditions
              </h3>
              <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                {invoice.terms}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
