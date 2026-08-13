export type Customer = {
  id: number
  name: string
  email: string | null
  phone: string | null
  whatsapp: string | null
  company_name: string | null
  status: string
  notes: string | null
  invoices_count?: number
  created_at?: string
}

export type InvoiceItem = {
  id?: number
  description: string
  quantity: string | number
  unit_price: string | number
  tax_rate: string | number
  line_subtotal?: string | number
  line_tax?: string | number
  line_total?: string | number
}

export type Payment = {
  id: number
  invoice_id: number
  amount: string
  currency: string
  method: string
  paid_at: string
  reference: string | null
  notes: string | null
}

export type Invoice = {
  id: number
  customer_id: number
  number: string
  status: string
  currency: string
  subtotal: string
  tax_total: string
  total: string
  amount_paid: string
  balance_due: string
  issue_date: string
  due_date: string
  notes: string | null
  aging_bucket: string | null
  customer?: Customer
  items?: InvoiceItem[]
  payments?: Payment[]
}

export type OverdueSummary = {
  count: number
  total_outstanding: number
  currency: string
  buckets: Record<string, { count: number; total: number }>
  data: Invoice[]
}
