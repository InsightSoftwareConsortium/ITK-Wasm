import { bufferToTypedArray, Image, FloatTypes, TypedArray } from 'itk-wasm'

async function download (url: string): Promise<Response> {
  const response = await fetch(url)
  // fetch resolves on a non-2xx response
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: ${response.status} ${response.statusText}`)
  }
  return response
}

async function readImageHTTP (url: string): Promise<Image> {
  const imageResponse = await download(`${url}/index.json`)
  const image = await imageResponse.json() as Image
  const dataResponse = await download(`${url}/data/data.raw`)
  image.data = bufferToTypedArray(image.imageType.componentType, await dataResponse.arrayBuffer()) as TypedArray
  const directionResponse = await download(`${url}/data/direction.raw`)
  image.direction = bufferToTypedArray(FloatTypes.Float64, await directionResponse.arrayBuffer()) as TypedArray
  return image
}

export default readImageHTTP
