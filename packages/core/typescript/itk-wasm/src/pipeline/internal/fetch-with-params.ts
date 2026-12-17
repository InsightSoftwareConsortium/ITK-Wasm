import RunPipelineOptions from '../run-pipeline-options.js'

async function fetchWithParams (
  url: string,
  queryParams?: RunPipelineOptions['pipelineQueryParams']
): Promise<Response> {
  const fullUrl = new URL(url, globalThis.location?.href)
  for (const [key, value] of Object.entries(queryParams ?? {})) {
    fullUrl.searchParams.set(key, value)
  }
  const response = await fetch(fullUrl)
  // Throw on non-2xx responses, as axios did; report only origin + path, since query params or credentials may hold tokens
  if (!response.ok) {
    throw new Error(
      `Failed to download ${fullUrl.origin}${fullUrl.pathname}: ${response.status} ${response.statusText}`
    )
  }
  return response
}

export default fetchWithParams
