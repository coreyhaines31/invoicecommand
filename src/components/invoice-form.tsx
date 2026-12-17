'use client'

import React from 'react'
import { useInvoiceStore } from '@/stores/invoice-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorBoundary } from '@/components/error-boundary'
import { VoiceToggle } from '@/components/voice/voice-toggle'
import { DocumentTypeToggle } from '@/components/document-type-toggle'
import { useVoiceCommands } from '@/hooks/use-voice-commands'
import { useUpgradeTriggers } from '@/hooks/use-upgrade-triggers'
import { useUserTier } from '@/hooks/use-user-tier'
import { useUser } from '@/hooks/use-user'
import { LogoUpload } from '@/components/logo-upload'
import { Plus, Trash2, Mic, Loader2, Share2, Save, ArrowRight } from 'lucide-react'
import { PaymentSettings } from '@/components/payment/payment-settings'
import { toast } from 'sonner'
import { validateExpirationDate } from '@/lib/utils'
import { ShareInvoiceDialog } from '@/components/dashboard/share-invoice-dialog'

export function InvoiceForm({ isGenerating }: { isGenerating: boolean }) {
  const invoice = useInvoiceStore()
  const { processVoiceCommand } = useVoiceCommands()
  const { triggerUpgrade } = useUpgradeTriggers()
  const { isAnonymous, loading: sessionLoading } = useUserTier()
  const { user } = useUser()
  const [isConverting, setIsConverting] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [shareDialogOpen, setShareDialogOpen] = React.useState(false)
  const [expirationDateError, setExpirationDateError] = React.useState<string | null>(null)

  const [voiceOpen, setVoiceOpen] = React.useState(false)
  const [showSender, setShowSender] = React.useState(false)
  const [showClient, setShowClient] = React.useState(false)

  const {
    // Data
    documentType,
    senderName, senderEmail, senderAddress, senderCity, senderState, senderZip, senderPhone,
    clientName, clientEmail, clientAddress, clientCity, clientState, clientZip,
    invoiceNumber, invoiceDate, dueDate, expirationDate,
    items, taxRate, discountRate, notes, terms, total, currency,
    paymentEnabled,
    collectSignature, signatureRequired, signedAt,

    // Actions
    updateSender, updateClient, updateInvoiceDetails,
    updateTax, updateDiscount,
    addItem, updateItem, removeItem,
    resetInvoice, updatePaymentSettings, updateEsignatureSettings, convertEstimateToInvoice
  } = invoice

  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency })

  const handleVoiceCommand = (transcript: string) => processVoiceCommand(transcript)

  const handleSaveInvoice = async () => {
    // Don't trigger the paywall during initial session load — useUserTier
    // starts at 'anonymous' until useSession resolves, so a fast click on a
    // logged-in user would otherwise see the upgrade modal incorrectly.
    if (sessionLoading) return

    if (isAnonymous) {
      triggerUpgrade('save-invoice')
      return
    }

    if (!user) return

    setIsSaving(true)
    try {
      const savedId = await invoice.saveToDatabase(user.id)
      if (savedId) {
        toast.success(`${documentType === 'estimate' ? 'Estimate' : 'Invoice'} saved to dashboard!`)
      } else {
        toast.error('Failed to save. Please try again.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handleShareInvoice = () => {
    if (!invoice.id) {
      toast.error('Please save the invoice first before sharing')
      return
    }

    setShareDialogOpen(true)
  }

  const handleExpirationDateChange = (value: string) => {
    updateInvoiceDetails('expirationDate', value)

    // Validate the expiration date
    if (value && documentType === 'estimate') {
      const validation = validateExpirationDate(value)
      if (!validation.valid) {
        setExpirationDateError(validation.error || 'Invalid expiration date')
      } else {
        setExpirationDateError(null)
      }
    } else {
      setExpirationDateError(null)
    }
  }

  const handleConvertToInvoice = async () => {
    if (documentType !== 'estimate') {
      toast.error('Only estimates can be converted to invoices')
      return
    }

    // The Convert button is only shown to signed-in users; conversion saves both documents
    if (sessionLoading || isAnonymous) return

    setIsConverting(true)
    toast.loading('Converting estimate to invoice...', { id: 'converting' })

    try {
      const newInvoiceId = await convertEstimateToInvoice()

      if (newInvoiceId) {
        toast.success('Estimate converted to invoice successfully!', { id: 'converting' })
      } else {
        toast.error('Failed to convert estimate to invoice. Please try again.', { id: 'converting' })
      }
    } catch {
      toast.error('An error occurred during conversion', { id: 'converting' })
    } finally {
      setIsConverting(false)
    }
  }

  return (
    <div className="space-y-4 [&_input[data-slot=input]]:h-10 [&_:focus]:scroll-mt-24 [&>[data-slot=card]]:gap-3 [&>[data-slot=card]]:py-5 max-sm:[&_[data-slot=card-content]]:px-4 max-sm:[&_[data-slot=card-header]]:px-4">
      <div className="flex items-center justify-between gap-2 lg:h-16">
        <DocumentTypeToggle />
        <Button variant="ghost" aria-expanded={voiceOpen} onClick={() => setVoiceOpen(!voiceOpen)}>
          <Mic /> Voice
        </Button>
      </div>
      {voiceOpen && <VoiceToggle onVoiceCommand={handleVoiceCommand} disabled={isGenerating} />}

      {/* Sender Information */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-lg text-foreground">From</CardTitle>
          <Button size="sm" variant="ghost" aria-expanded={showSender} onClick={() => setShowSender(!showSender)}>
            <Plus className={showSender ? 'rotate-45' : ''} /> Address, phone & logo
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
              {/* Row 1: Business Name + Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="senderName">Business Name</Label>
                  <Input
                    id="senderName"
                    value={senderName}
                    onChange={(e) => updateSender('senderName', e.target.value)}
                    placeholder="Your Business Name"
                    autoComplete="organization"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senderEmail">Email</Label>
                  <Input
                    id="senderEmail"
                    type="email"
                    value={senderEmail}
                    onChange={(e) => updateSender('senderEmail', e.target.value)}
                    placeholder="business@example.com"
                    autoComplete="email"
                    spellCheck={false}
                  />
                </div>
              </div>

            <div hidden={!showSender} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="senderAddress">Address</Label>
                  <Input
                    id="senderAddress"
                    value={senderAddress}
                    onChange={(e) => updateSender('senderAddress', e.target.value)}
                    placeholder="123 Business St"
                    autoComplete="street-address"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senderPhone">Phone (Optional)</Label>
                  <Input
                    id="senderPhone"
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => updateSender('senderPhone', e.target.value)}
                    placeholder="(555) 123-4567"
                    autoComplete="tel"
                    inputMode="tel"
                  />
                </div>
              </div>

              {/* Row 3: City + State + ZIP */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="senderCity">City</Label>
                  <Input
                    id="senderCity"
                    value={senderCity}
                    onChange={(e) => updateSender('senderCity', e.target.value)}
                    placeholder="City"
                    autoComplete="address-level2"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senderState">State</Label>
                  <Input
                    id="senderState"
                    value={senderState}
                    onChange={(e) => updateSender('senderState', e.target.value)}
                    placeholder="State"
                    autoComplete="address-level1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senderZip">ZIP Code</Label>
                  <Input
                    id="senderZip"
                    value={senderZip}
                    onChange={(e) => updateSender('senderZip', e.target.value)}
                    placeholder="12345"
                    autoComplete="postal-code"
                    inputMode="numeric"
                  />
                </div>
              </div>
              <LogoUpload />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Client Information */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-lg text-foreground">Bill To</CardTitle>
          <Button size="sm" variant="ghost" aria-expanded={showClient} onClick={() => setShowClient(!showClient)}>
            <Plus className={showClient ? 'rotate-45' : ''} /> Billing address
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name</Label>
              <Input
                id="clientName"
                value={clientName}
                onChange={(e) => updateClient('clientName', e.target.value)}
                placeholder="Client Name"
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientEmail">Client Email</Label>
              <Input
                id="clientEmail"
                type="email"
                value={clientEmail}
                onChange={(e) => updateClient('clientEmail', e.target.value)}
                placeholder="client@example.com"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          </div>

          <div hidden={!showClient} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="clientAddress">Address</Label>
            <Input
              id="clientAddress"
              value={clientAddress}
              onChange={(e) => updateClient('clientAddress', e.target.value)}
              placeholder="123 Client St"
              autoComplete="off"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="clientCity">City</Label>
              <Input
                id="clientCity"
                value={clientCity}
                onChange={(e) => updateClient('clientCity', e.target.value)}
                placeholder="City"
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientState">State</Label>
              <Input
                id="clientState"
                value={clientState}
                onChange={(e) => updateClient('clientState', e.target.value)}
                placeholder="State"
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientZip">ZIP Code</Label>
              <Input
                id="clientZip"
                value={clientZip}
                onChange={(e) => updateClient('clientZip', e.target.value)}
                placeholder="12345"
                autoComplete="off"
                inputMode="numeric"
              />
            </div>
          </div>
          </div>
        </CardContent>
      </Card>

      {/* Document Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-foreground">
            {documentType === 'estimate' ? 'Estimate Details' : 'Invoice Details'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="invoiceNumber">
                {documentType === 'estimate' ? 'Estimate Number' : 'Invoice Number'}
              </Label>
              <Input
                id="invoiceNumber"
                value={invoiceNumber}
                onChange={(e) => updateInvoiceDetails('invoiceNumber', e.target.value)}
                placeholder={documentType === 'estimate' ? 'EST-1001' : 'INV-1001'}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invoiceDate">
                {documentType === 'estimate' ? 'Estimate Date' : 'Invoice Date'}
              </Label>
              <Input
                id="invoiceDate"
                type="date"
                value={invoiceDate}
                onChange={(e) => updateInvoiceDetails('invoiceDate', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={documentType === 'estimate' ? 'expirationDate' : 'dueDate'}>
                {documentType === 'estimate' ? 'Valid Until' : 'Due Date'}
              </Label>
              <Input
                id={documentType === 'estimate' ? 'expirationDate' : 'dueDate'}
                type="date"
                value={documentType === 'estimate' ? (expirationDate || '') : dueDate}
                onChange={(e) => {
                  if (documentType === 'estimate') {
                    handleExpirationDateChange(e.target.value)
                  } else {
                    updateInvoiceDetails('dueDate', e.target.value)
                  }
                }}
                className={expirationDateError && documentType === 'estimate' ? 'border-red-500' : ''}
              />
              {expirationDateError && documentType === 'estimate' && (
                <p className="text-sm text-red-500">{expirationDateError}</p>
              )}
            </div>
          </div>

          {/* E-signature settings for estimates */}
          {documentType === 'estimate' && (
            <div className="space-y-3 pt-2 border-t">
              <Label className="text-sm font-medium">Electronic signature</Label>
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={collectSignature !== false}
                  onChange={(e) => updateEsignatureSettings({ collectSignature: e.target.checked })}
                  disabled={Boolean(signedAt)}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">Collect signature</span>
                  <span className="block text-xs text-muted-foreground">
                    Show the recipient a signature pad on the public estimate page.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={signatureRequired === true}
                  onChange={(e) => updateEsignatureSettings({ signatureRequired: e.target.checked })}
                  disabled={Boolean(signedAt) || collectSignature === false}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">Mark signature as required</span>
                  <span className="block text-xs text-muted-foreground">
                    Show a prominent &ldquo;signature required&rdquo; notice on the public estimate page.
                  </span>
                </span>
              </label>
              {signedAt && (
                <p className="text-xs text-muted-foreground">
                  Signed estimates are locked — these settings can no longer be changed.
                </p>
              )}
            </div>
          )}

          {/* Convert to Invoice button for estimates */}
          {documentType === 'estimate' && !isAnonymous && (
            <Button
              type="button"
              onClick={handleConvertToInvoice}
              variant="outline"
              className="w-full"
              disabled={isConverting || sessionLoading}
            >
              {isConverting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Convert to Invoice
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Line Items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Line Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item, index) => (
            <fieldset key={index} className="grid min-w-0 grid-cols-[1fr_1.2fr_auto] sm:grid-cols-[minmax(0,1fr)_5rem_6rem_auto] items-end gap-3 border-b pb-4">
              <legend className="sr-only">Item {index + 1}</legend>
              <div className="col-span-full space-y-2 sm:col-span-1">
                <Label htmlFor={`item-description-${index}`}>Description</Label>
                <Input
                  id={`item-description-${index}`}
                  value={item.description}
                  onChange={(e) => updateItem(index, 'description', e.target.value)}
                  placeholder="Service or product description"
                />
              </div>

              <div className="contents">
                <div className="space-y-2">
                  <Label htmlFor={`item-quantity-${index}`}>Quantity</Label>
                  <Input
                    id={`item-quantity-${index}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.quantity}
                    onFocus={(event) => event.target.select()}
                    onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    inputMode="decimal"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`item-price-${index}`}>Rate ({currency === 'USD' ? '$' : currency})</Label>
                  <Input
                    id={`item-price-${index}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.price}
                    onFocus={(event) => event.target.select()}
                    onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    inputMode="decimal"
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="flex h-10 items-center justify-end text-sm font-semibold tabular-nums">
                {money.format(Number(item.quantity) * Number(item.price))}
                {items.length > 1 && (
                  <Button
                    onClick={() => {
                      removeItem(index)
                      const next = Math.min(index, items.length - 2)
                      requestAnimationFrame(() => document.getElementById(`item-description-${next}`)?.focus())
                    }}
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remove item ${index + 1}`}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" className="h-10" onClick={() => {
              addItem()
              requestAnimationFrame(() => document.getElementById(`item-description-${items.length}`)?.focus())
            }}>
              <Plus /> Add Item
            </Button>
            <span className="text-sm tabular-nums">Subtotal <strong>{money.format(invoice.subtotal)}</strong></span>
          </div>
        </CardContent>
      </Card>

      {/* Tax & Discount */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Tax & Discount</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="taxRate">Tax Rate (%)</Label>
              <Input
                id="taxRate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={taxRate}
                onFocus={(event) => event.target.select()}
                onChange={(e) => updateTax(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                inputMode="decimal"
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="discountRate">Discount Rate (%)</Label>
              <Input
                id="discountRate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={discountRate}
                onFocus={(event) => event.target.select()}
                onChange={(e) => updateDiscount(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                inputMode="decimal"
                autoComplete="off"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notes & Terms */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Additional Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => updateInvoiceDetails('notes', e.target.value)}
              placeholder="Additional notes for your client..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="terms">Terms & Conditions</Label>
            <Textarea
              id="terms"
              value={terms}
              onChange={(e) => updateInvoiceDetails('terms', e.target.value)}
              placeholder="Payment terms and conditions..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Payment Settings: estimates are not paid online, so the share page shows no payment panel for them */}
      {documentType !== 'estimate' && (
        <PaymentSettings
          paymentEnabled={paymentEnabled || false}
          onPaymentToggle={(enabled) => updatePaymentSettings({ paymentEnabled: enabled })}
          invoiceTotal={total}
          currency={currency}
        />
      )}

      {/* Actions */}
      <ErrorBoundary>
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={resetInvoice}
              variant="outline"
              className="flex-1"
              disabled={isGenerating}
            >
              Reset {documentType === 'estimate' ? 'Estimate' : 'Invoice'}
            </Button>

            {/* Save Button */}
            <Button
              onClick={handleSaveInvoice}
              variant="outline"
              className="flex-1"
              disabled={isGenerating || isSaving || sessionLoading}
            >
              {isSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {isSaving ? 'Saving...' : `Save ${documentType === 'estimate' ? 'Estimate' : 'Invoice'}`}
            </Button>

          </div>

          {/* Share Button (only show if invoice is saved) */}
          {invoice.id && (
            <Button
              onClick={handleShareInvoice}
              variant="outline"
              className="w-full"
              disabled={isGenerating}
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share {documentType === 'estimate' ? 'Estimate' : 'Invoice'} Link
            </Button>
          )}
          <ShareInvoiceDialog
            invoiceId={invoice.id ?? null}
            invoiceNumber={invoiceNumber}
            open={shareDialogOpen}
            onOpenChange={setShareDialogOpen}
          />
        </div>

      </ErrorBoundary>
    </div>
  )
}
