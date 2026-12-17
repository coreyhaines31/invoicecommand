import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { InvoiceWorkspace } from '@/components/invoice-workspace'
import { useInvoiceStore } from '@/stores/invoice-store'

jest.mock('@/hooks/use-pdf-download', () => ({ usePDFDownload: () => ({}) }))
jest.mock('@/components/invoice-style-dropdown', () => ({ InvoiceStyleDropdown: () => null }))
jest.mock('@/components/invoice-form', () => ({
  InvoiceForm: () => <input aria-label="Rate" />,
}))

it('keeps the interrupted field mounted and returns focus there after a preview tap', async () => {
  useInvoiceStore.setState({
    items: [
      { description: 'Proofs', quantity: 2, price: 25 },
      { description: '', quantity: 1, price: 0 },
    ],
  })
  render(<InvoiceWorkspace />)
  const field = screen.getByLabelText('Rate')
  field.focus()
  const trigger = screen.getByRole('button', { name: 'Preview' })
  fireEvent.pointerDown(trigger)
  trigger.focus()
  fireEvent.click(trigger)
  const preview = within(screen.getByRole('dialog'))
  expect(preview.getAllByRole('row')).toHaveLength(2) // header and one non-empty item
  expect(preview.getByText('Proofs')).toBeVisible()
  fireEvent.click(preview.getByRole('button', { name: 'Edit' }))
  await waitFor(() => expect(field).toHaveFocus())
})
