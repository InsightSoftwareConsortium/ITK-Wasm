import test from 'ava'

import runPipelineEmscripten from '../../../dist/pipeline/internal/run-pipeline-emscripten.js'
import { InterfaceTypes, Image, PolyData } from '../../../dist/index-node.js'

// Records the bytes and JSON that runPipelineEmscripten hands to the module.
function createRecordingModule () {
  const HEAPU8 = new Uint8Array(4096)
  const arrays = new Map()
  const json = new Map()
  let end = 8
  const allocate = (size) => {
    const ptr = end
    end += size
    return ptr
  }
  return {
    HEAPU8,
    inputBytes: (subIndex) => {
      const { ptr, size } = arrays.get(subIndex)
      return HEAPU8.slice(ptr, ptr + size)
    },
    inputJSON: () => json.get(0),
    ccall: (name, returnType, argTypes, args) => {
      if (name === 'itk_wasm_input_array_alloc') {
        const [, , subIndex, size] = args
        const ptr = allocate(size)
        arrays.set(subIndex, { ptr, size })
        return ptr
      }
      return allocate(args[2])
    },
    lengthBytesUTF8: (text) => new TextEncoder().encode(text).length,
    stringToUTF8: (text) => json.set(0, JSON.parse(text)),
    resetModuleStdout: () => {},
    resetModuleStderr: () => {},
    getModuleStdout: () => '',
    getModuleStderr: () => '',
    stackSave: () => 0,
    stackRestore: () => {},
    callMain: () => 0
  }
}

function runWithInput (type, data) {
  const pipelineModule = createRecordingModule()
  runPipelineEmscripten(pipelineModule, [], [], [{ type, data }])
  return pipelineModule
}

test('an image whose data is a view passes only the viewed pixels', (t) => {
  const volume = Uint16Array.from({ length: 24 }, (_, i) => i)
  const image = new Image()
  image.size = [4, 3]
  image.data = volume.subarray(12)

  const pipelineModule = runWithInput(InterfaceTypes.Image, image)

  const pixels = new Uint16Array(pipelineModule.inputBytes(0).buffer)
  t.deepEqual(pixels, volume.slice(12))
})

test('a binary stream whose data is a view passes only the viewed bytes', (t) => {
  const file = Uint8Array.from({ length: 16 }, (_, i) => i)

  const pipelineModule = runWithInput(InterfaceTypes.BinaryStream, {
    data: file.subarray(4, 10)
  })

  t.deepEqual(pipelineModule.inputBytes(0), file.slice(4, 10))
  t.is(pipelineModule.inputJSON().size, 6)
})

test('poly data passes its cell data', (t) => {
  const polyData = new PolyData()
  polyData.pointData = new Float32Array([1, 2, 3, 4])
  polyData.cellData = new Float32Array([50, 60])

  const pipelineModule = runWithInput(InterfaceTypes.PolyData, polyData)

  const pointData = new Float32Array(pipelineModule.inputBytes(5).buffer)
  const cellData = new Float32Array(pipelineModule.inputBytes(6).buffer)
  t.deepEqual(pointData, polyData.pointData)
  t.deepEqual(cellData, polyData.cellData)
})
