import api from './api'
import type { AiAction, AiConversation, ChatResponse } from '../types/ai'

export async function fetchSuggested() {
  const { data } = await api.get<{ data: string[] }>('/ai/suggested')
  return data.data
}

export async function fetchConversations() {
  const { data } = await api.get<{ data: AiConversation[] }>('/ai/conversations')
  return data.data
}

export async function fetchConversation(id: number) {
  const { data } = await api.get<{ conversation: AiConversation }>(`/ai/conversations/${id}`)
  return data.conversation
}

export async function startConversation(message: string) {
  const { data } = await api.post<ChatResponse>('/ai/conversations', { message })
  return data
}

export async function sendMessage(conversationId: number, message: string) {
  const { data } = await api.post<ChatResponse>(`/ai/conversations/${conversationId}/messages`, {
    message,
  })
  return data
}

export async function fetchActions(status?: string) {
  const { data } = await api.get<{ data: AiAction[] }>('/ai/actions', {
    params: status ? { status } : undefined,
  })
  return data.data
}

export async function approveAction(id: number, note?: string) {
  const { data } = await api.post<{ action: AiAction }>(`/ai/actions/${id}/approve`, { note })
  return data.action
}

export async function rejectAction(id: number, note?: string) {
  const { data } = await api.post<{ action: AiAction }>(`/ai/actions/${id}/reject`, { note })
  return data.action
}
