import { API_PREFIX } from '../shared/constants.ts'
import type {
  AgentsCopyOutcome,
  AgentsDocument,
  AgentsParseResult,
  ApiFailure,
  ApiResponse,
  ApiSuccess,
  RuleDetail,
  TargetPreview,
} from '../shared/types.ts'

async function request<T extends ApiSuccess = ApiSuccess>(
  method: string,
  path: string,
  payload?: unknown,
): Promise<ApiResponse<T> | ApiFailure> {
  const init: RequestInit = {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { accept: 'application/json' },
  }
  if (payload !== undefined) {
    init.headers = { ...init.headers, 'content-type': 'application/json' }
    init.body = JSON.stringify(payload)
  }
  let response: Response
  try {
    response = await fetch(`${API_PREFIX}${path}`, init)
  } catch (error) {
    return { ok: false, error: { code: 'NETWORK', message: error instanceof Error ? error.message : String(error) } }
  }
  let parsed: unknown
  try {
    parsed = await response.json()
  } catch {
    return { ok: false, error: { code: 'BAD_RESPONSE', message: 'invalid JSON response', details: { status: response.status } } }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: { code: 'BAD_RESPONSE', message: 'invalid response body', details: { status: response.status } } }
  }
  return parsed as ApiResponse<T> | ApiFailure
}

export const api = {
  getState: () => request('GET', '/state'),
  getRule: (id: string) => request<ApiSuccess & { detail: RuleDetail }>('GET', `/rules/${encodeURIComponent(id)}`),
  previewTarget: (id: string) => request<ApiSuccess & { preview: TargetPreview }>('GET', `/targets/${encodeURIComponent(id)}/preview`),
  readAgents: (id: string) => request<ApiSuccess & { document: AgentsDocument }>('GET', `/targets/${encodeURIComponent(id)}/agents`),
  saveAgents: (id: string, body: { text: string; expectedVersion: string | null; confirmBlockChange?: boolean }) =>
    request<ApiSuccess & { document: AgentsDocument }>('PUT', `/targets/${encodeURIComponent(id)}/agents`, body),
  parseAgents: (id: string, body: { expectedVersion: string | null }) =>
    request<ApiSuccess & { document: AgentsDocument; parse: AgentsParseResult }>('POST', `/targets/${encodeURIComponent(id)}/agents/parse`, body),
  copyAgents: (id: string, body: { expectedVersion: string | null; cards: Array<{ title: string; body: string; categoryId: string | null; tagIds: string[] }> }) =>
    request<ApiSuccess & AgentsCopyOutcome>('POST', `/targets/${encodeURIComponent(id)}/agents/copy-rules`, body),
  mutation: (method: string, path: string, body?: unknown) => request(method, path, body ?? {}),
}
