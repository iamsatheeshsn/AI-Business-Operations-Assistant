import api from './api'
import type { KnowledgeDocument } from '../types/documents'

export async function fetchDocuments() {
  const { data } = await api.get<{ data: KnowledgeDocument[] }>('/documents')
  return data.data
}

export async function fetchDocument(id: number) {
  const { data } = await api.get<{ document: KnowledgeDocument }>(`/documents/${id}`)
  return data.document
}

export async function uploadDocument(form: FormData) {
  const { data } = await api.post<{ document: KnowledgeDocument }>('/documents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.document
}

export async function deleteDocument(id: number) {
  await api.delete(`/documents/${id}`)
}

export async function reindexDocument(id: number) {
  const { data } = await api.post<{ document: KnowledgeDocument }>(`/documents/${id}/reindex`)
  return data.document
}

export async function downloadDocument(doc: KnowledgeDocument) {
  const { data } = await api.get<Blob>(`/documents/${doc.id}/download`, {
    responseType: 'blob',
  })
  const filename = doc.original_name || `${doc.title || 'document'}.bin`
  const url = URL.createObjectURL(data)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
