'use client'

import { useInvoiceStore } from '@/stores/invoice-store'
import { cn } from '@/lib/utils'
import { FileText, FileCheck } from 'lucide-react'

export function DocumentTypeToggle() {
  const documentType = useInvoiceStore((state) => state.documentType)
  const updateDocumentType = useInvoiceStore((state) => state.updateDocumentType)

  const handleToggle = async (type: 'invoice' | 'estimate') => {
    if (type !== documentType) {
      await updateDocumentType(type)
    }
  }

  return (
    <div>
      <div role="group" aria-label="Document Type" aria-describedby="document-purpose" className="flex p-1 bg-foreground/5 rounded-lg max-sm:[&_button]:px-2 max-[360px]:[&_svg]:hidden">
        <button
          type="button"
          aria-pressed={documentType === 'invoice'}
          onClick={() => handleToggle('invoice')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-all',
            documentType === 'invoice'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <FileText className="w-4 h-4" />
          Invoice
        </button>
        <button
          type="button"
          aria-pressed={documentType === 'estimate'}
          onClick={() => handleToggle('estimate')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-all',
            documentType === 'estimate'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <FileCheck className="w-4 h-4" />
          Estimate
        </button>
      </div>
      <p className="sr-only" id="document-purpose">
        {documentType === 'invoice'
          ? 'Create an invoice for payment collection'
          : 'Create an estimate or quote for client approval'}
      </p>
    </div>
  )
}
