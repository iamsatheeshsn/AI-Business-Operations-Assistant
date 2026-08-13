import api from './api'
import type { Customer, Invoice, OverdueSummary, Payment } from '../types/business'

export async function fetchCustomers(params?: { q?: string; status?: string }) {
  const { data } = await api.get<{ data: Customer[] }>('/customers', { params })
  return data.data
}

export async function createCustomer(payload: Partial<Customer>) {
  const { data } = await api.post<{ customer: Customer }>('/customers', payload)
  return data.customer
}

export async function updateCustomer(id: number, payload: Partial<Customer>) {
  const { data } = await api.patch<{ customer: Customer }>(`/customers/${id}`, payload)
  return data.customer
}

export async function deleteCustomer(id: number) {
  const { data } = await api.delete<{ message: string }>(`/customers/${id}`)
  return data
}

export async function fetchInvoices(params?: {
  status?: string
  customer_id?: number
  overdue?: boolean
}) {
  const { data } = await api.get<{ data: Invoice[] }>('/invoices', { params })
  return data.data
}

export async function fetchInvoice(id: number) {
  const { data } = await api.get<{ data: Invoice } | Invoice>(`/invoices/${id}`)
  if (data && typeof data === 'object' && 'data' in data && (data as { data: Invoice }).data) {
    return (data as { data: Invoice }).data
  }
  return data as Invoice
}

export async function updateInvoice(
  id: number,
  payload: Partial<{
    status: string
    notes: string | null
    issue_date: string
    due_date: string
  }>,
) {
  const { data } = await api.patch<{ invoice: Invoice }>(`/invoices/${id}`, payload)
  return data.invoice
}

export async function createInvoice(payload: {
  customer_id: number
  issue_date: string
  due_date: string
  currency?: string
  notes?: string
  items: Array<{
    description: string
    quantity: number
    unit_price: number
    tax_rate?: number
  }>
}) {
  const { data } = await api.post<{ invoice: Invoice }>('/invoices', payload)
  return data.invoice
}

export async function fetchOverdue() {
  const { data } = await api.get<OverdueSummary>('/invoices/overdue')
  return data
}

export async function createPayment(
  invoiceId: number,
  payload: {
    amount: number
    paid_at: string
    method?: string
    reference?: string
  },
) {
  const { data } = await api.post<{ payment: Payment; invoice: Invoice }>(
    `/invoices/${invoiceId}/payments`,
    payload,
  )
  return data
}

export function money(amount: string | number, currency = 'AED') {
  const value = typeof amount === 'string' ? Number(amount) : amount
  return `${currency} ${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
