export interface User {
  id: string
  name: string
  email: string
  plan: 'Free' | 'Pro' | 'Power' | 'Admin'
  planId?: 'free' | 'pro' | 'power'
  credits: number
  creditLimit: number
  avatarColor: string
  isSuperuser?: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  agent?: string
  documentId?: string
  documentName?: string
  createdAt: string
}

export interface ChatThread {
  id: string
  title: string
  updatedAt: string
  preview: string
  pinned?: boolean
  archived?: boolean
  projectId?: string | null
}

export interface ProjectSummary {
  id: string
  name: string
  description: string
  tasksDone: number
  tasksTotal: number
  updatedAt: string
  tag: string
  instructions?: string
  chatCount?: number
  documentCount?: number
}

export interface DocumentItem {
  id: string
  name: string
  type: 'PDF' | 'DOCX' | 'CSV' | 'XLSX' | 'TXT'
  size: string
  uploadedAt: string
  status: 'Ready' | 'Processing' | 'Failed'
}
