/** Общая точка запросов: JWT передаётся только нашему API того же origin. */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const token = localStorage.getItem('gostim-token')
  let result
  try {
    result = await fetch('/api' + path, {
      method,
      signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: body && JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error(
      'Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.',
    )
  }
  if (!result.ok) {
    const data = await result.json().catch(() => ({}))
    if (
      result.status === 401 &&
      token &&
      token === localStorage.getItem('gostim-token') &&
      !path.startsWith('/auth/')
    ) {
      window.dispatchEvent(new Event('session-expired'))
    }
    throw new Error(
      typeof data.detail === 'string'
        ? data.detail
        : 'Не удалось выполнить запрос',
    )
  }
  return result.status === 204 ? null : result.json()
}
