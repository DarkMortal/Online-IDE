// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import Run from '../src/components/run/Run'

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  dispatch: vi.fn(),
  toast: vi.fn(),
  editor: { code: 'print(input())', language: 'python', input: '', isRunning: false },
}))

vi.mock('axios', () => ({ default: { post: mocks.post, isAxiosError: () => false } }))
vi.mock('react-redux', () => ({
  useDispatch: () => mocks.dispatch,
  useSelector: (selector: (state: { editor: typeof mocks.editor }) => unknown) => selector({ editor: mocks.editor }),
}))
vi.mock('@chakra-ui/react', () => ({
  Button: ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) =>
    <button onClick={onClick}>{children}</button>,
  useToast: () => mocks.toast,
}))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.post.mockResolvedValue({ data: { Message: 'ok', Type: 'success', Time: '1' } })
  mocks.editor.input = ''
})
afterEach(cleanup)

async function runWithInput(input: string) {
  mocks.editor.input = input
  const view = render(<Run />)
  fireEvent.click(view.getByRole('button', { name: 'Run' }))
  await waitFor(() => expect(mocks.post).toHaveBeenCalledOnce())
  return mocks.post.mock.calls[0][1]
}

describe('program input', () => {
  it('preserves spaces and blank lines in the request', async () => {
    const body = await runWithInput('  hello  \n\n   \nworld ')
    expect(body.inputs).toEqual(['  hello  ', '', '   ', 'world '])
  })
  it('preserves whitespace-only input', async () => {
    const body = await runWithInput('   ')
    expect(body.inputs).toEqual(['   '])
  })
  it('sends no input for an empty field', async () => {
    const body = await runWithInput('')
    expect(body.inputs).toEqual([])
  })
})
