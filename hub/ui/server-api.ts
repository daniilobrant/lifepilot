import { reach,readJson } from './reach.ts'
import { offerUndo,undoFor } from './undo.tsx'

/** Gemeinsamer Weg zum Server. Nach dem Abhaken bietet er „Rückgängig“ an (undo.tsx). */
export async function api<T>(path: string, payload?: object, timeout?: number): Promise<T> {
  const undo = await undoFor(request, path, payload)
  const value = await request<T>(path, payload, timeout)
  if (undo) offerUndo(undo)
  return value
}
export async function request<T>(path: string, payload?: object, timeout = 7000): Promise<T> {
  const response = await reach('/api' + path, {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(timeout),
  })
  const value = await readJson(response)
  if (!response.ok) throw Object.assign(new Error(value.error), { status:response.status })
  return value
}
