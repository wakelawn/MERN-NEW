export async function request(path = '', method = 'GET', data, signal) {
  const response = await fetch('/api/v1/tasks' + path, {
    method, signal,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(data)
  })
  if (response.status === 204) return
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Please try again.')
  return result
}
