'use client'

import { useRef } from 'react'
import { ArrowLeft, Download, Eye, Loader2, X } from 'lucide-react'
import { usePDFDownload } from '@/hooks/use-pdf-download'
import { useInvoiceStore } from '@/stores/invoice-store'
import { Button } from './ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog'
import { InvoiceForm } from './invoice-form'
import { InvoicePreview } from './invoice-preview'
import { InvoiceStyleDropdown } from './invoice-style-dropdown'

export function InvoiceWorkspace() {
  const invoice = useInvoiceStore()
  const { downloadPDF, isGenerating, error, clearError } = usePDFDownload()
  const editing = useRef<HTMLElement | null>(null)
  const download = (
    <Button
      size="lg"
      className="bg-primary text-black hover:bg-primary/85 font-semibold max-sm:has-[>svg]:px-2 max-[370px]:[&_svg]:hidden"
      disabled={isGenerating}
      onClick={() => downloadPDF(invoice)}
    >
      {isGenerating ? <Loader2 className="animate-spin" /> : <Download />}
      {isGenerating ? 'Preparing…' : 'Download PDF'}
    </Button>
  )
  const warning = error && (
    <div
      role="alert"
      className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-card p-2 text-sm text-destructive"
    >
      {error}
      <Button aria-label="Dismiss error" size="icon" variant="ghost" onClick={clearError}>
        <X />
      </Button>
    </div>
  )
  const preview = (
    <div
      data-exclude
      tabIndex={0}
      role="region"
      aria-label="Document preview"
      className="min-h-0 overflow-auto rounded-lg shadow-md focus-visible:ring-2 focus-visible:ring-ring"
    >
      <InvoicePreview />
    </div>
  )

  return (
    <main
      onInput={error ? clearError : undefined}
      className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2 lg:gap-8"
    >
      <div className="sticky top-0 z-20 space-y-2 bg-background py-2 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 text-sm font-semibold tabular-nums wrap-anywhere" data-exclude>
            <span className="block text-xs font-normal text-muted-foreground">Total</span>
            {invoice.total.toLocaleString('en-US', { style: 'currency', currency: invoice.currency })}
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="ml-auto h-10 bg-card max-sm:has-[>svg]:px-2 max-[370px]:[&_svg]:hidden"
                onPointerDown={() => {
                  const field = document.activeElement
                  editing.current =
                    field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field : null
                }}
              >
                <Eye /> Preview
              </Button>
            </DialogTrigger>
            <DialogContent
              showCloseButton={false}
              aria-describedby={undefined}
              className="flex h-dvh max-w-full flex-col rounded-none border-0 p-3 sm:max-w-2xl"
              onCloseAutoFocus={(event) => {
                // Keyboard users return to the trigger. A tap can interrupt a field mid-edit.
                if (editing.current) {
                  event.preventDefault()
                  editing.current.focus({ preventScroll: true })
                  editing.current = null
                }
              }}
            >
              <DialogTitle className="sr-only">Live preview</DialogTitle>
              <div className="flex items-center justify-between">
                <DialogClose asChild>
                  <Button variant="ghost" size="lg">
                    <ArrowLeft /> Edit
                  </Button>
                </DialogClose>
                {download}
              </div>
              {warning}
              {preview}
              <div className="self-end">
                <InvoiceStyleDropdown />
              </div>
            </DialogContent>
          </Dialog>
          {download}
        </div>
        {warning}
      </div>
      <InvoiceForm isGenerating={isGenerating} />
      <aside className="sticky top-0 hidden max-h-dvh flex-col gap-4 pb-4 lg:flex">
        <div className="flex h-16 shrink-0 items-center gap-4">
          <h2 className="mr-auto flex items-center gap-2 font-semibold">
            <span className="size-2 rounded-full bg-primary ring-4 ring-primary/15" /> Live preview
          </h2>
          <InvoiceStyleDropdown />
          {download}
        </div>
        {warning}
        {preview}
      </aside>
    </main>
  )
}
