async function request(method, id, data) {
  const path = id ? '/api/tasks/' + encodeURIComponent(id) : '/api/tasks'
  let response
  try {
    response = await fetch(path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error('Could not reach the task server. Check the connection and try again.')
  }
  if (response.status === 204 && method === 'DELETE') return
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(typeof result?.error === 'string' ? result.error :
      'The task server could not process your request. Please try again.')
  }
  const validTask = task => typeof task?._id === 'string' &&
    typeof task.title === 'string' && typeof task.completed === 'boolean'
  if (method === 'GET' ? !Array.isArray(result) || !result.every(validTask) : !validTask(result)) {
    throw new Error('Unexpected response from the task server. Please reload.')
  }
  return result
}

export const listTasks = () => request('GET')
export const createTask = data => request('POST', null, data)
export const updateTask = (id, data) => request('PATCH', id, data)
export const deleteTask = id => request('DELETE', id)
