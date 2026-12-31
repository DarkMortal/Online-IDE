// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import App from '../src/App'
import { setInput, setOutput, setOutputType } from '../src/store/editorSlice'

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  fetch: vi.fn(),
  toast: vi.fn(),
}))

vi.mock('react-redux', () => ({ useDispatch: () => mocks.dispatch }))
vi.mock('@chakra-ui/react', () => ({
  ColorModeScript: () => null,
  useToast: () => mocks.toast,
}))
vi.mock('../src/themeConfig', () => ({ default: { config: { initialColorMode: 'dark' } } }))
vi.mock('../src/lib/dataFetch', () => ({ fetchEditorState: mocks.fetch }))
vi.mock('../src/components/codeblock/Code', () => ({ default: () => null }))
vi.mock('../src/components/run/Run', () => ({ default: () => null }))
vi.mock('../src/components/userinput/InputParams', () => ({ default: () => null }))
vi.mock('../src/components/output/Output', () => ({ default: () => null }))
vi.mock('../src/components/language/LanguageSelector', () => ({ default: () => null }))
vi.mock('../src/components/share/Share', () => ({ default: () => null }))
vi.mock('../src/components/flexcontainer/FlexContainer', () => ({
  FlexColumnContainer: () => null,
  FlexRowContainer: () => null,
  FlexWrap: { WRAP_FLEX: 'wrap' },
  ROW_MAIN_AXIS_ALIGNMENT: { RIGHT: 'right' },
}))

beforeEach(() => {
  vi.clearAllMocks()
  window.history.replaceState({}, '', '/?share=example')
})
afterEach(cleanup)

describe('loading a shared editor state', () => {
  it('defaults omitted input and output to empty strings and a success type', async () => {
    mocks.fetch.mockResolvedValue({ code: 'print(1)', language: 'python' })
    render(<App />)
    await waitFor(() => expect(mocks.dispatch).toHaveBeenCalledWith(setOutputType('success')))
    expect(mocks.dispatch).toHaveBeenCalledWith(setInput(''))
    expect(mocks.dispatch).toHaveBeenCalledWith(setOutput(''))
  })

  it('preserves saved input, output and error type', async () => {
    mocks.fetch.mockResolvedValue({
      code: 'print(1)', language: 'python', input: '42', output: 'Traceback', outputType: 'error',
    })
    render(<App />)
    await waitFor(() => expect(mocks.dispatch).toHaveBeenCalledWith(setOutputType('error')))
    expect(mocks.dispatch).toHaveBeenCalledWith(setInput('42'))
    expect(mocks.dispatch).toHaveBeenCalledWith(setOutput('Traceback'))
  })
})
