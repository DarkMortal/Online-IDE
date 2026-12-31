// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import Share from '../src/components/share/Share'

const mocks = vi.hoisted(() => ({
  update: vi.fn(),
  toast: vi.fn(),
  close: vi.fn(),
  clipboard: vi.fn(),
  dispatch: vi.fn(),
  state: { editor: { code: 'print(1)', language: 'python', sharableLink: 'existing' } },
}))

vi.mock('@chakra-ui/react', async () => {
  const React = await import('react')
  const Container = ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children)
  const Button = ({ children, onClick }: { children?: React.ReactNode; onClick?: () => void }) =>
    React.createElement('button', { onClick }, children)
  const Switch = ({ ref }: { ref?: React.Ref<HTMLInputElement> }) =>
    React.createElement('input', { type: 'checkbox', defaultChecked: true, ref })
  return {
    Button, Switch, FormLabel: Container, Modal: Container, ModalOverlay: Container,
    ModalContent: Container, ModalHeader: Container, ModalFooter: Container,
    ModalBody: Container, ModalCloseButton: Container,
    useDisclosure: () => ({ isOpen: true, onOpen: () => {}, onClose: mocks.close }),
    useToast: () => mocks.toast,
  }
})
vi.mock('react-redux', () => ({
  useDispatch: () => mocks.dispatch,
  useSelector: (selector: (state: typeof mocks.state) => unknown) => selector(mocks.state),
}))
vi.mock('../src/components/flexcontainer/FlexContainer', () => ({
  FlexRowContainer: ({ children }: { children: React.ReactNode }) => children,
  ROW_CROSS_AXIS_ALIGNMENT: { CENTER: 'center' },
}))
vi.mock('../src/lib/dataUpdate', () => ({ updateEditorState: mocks.update }))
vi.mock('../src/lib/linkGenerator', () => ({ saveEditorState: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.clipboard.mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: mocks.clipboard },
  })
})
afterEach(cleanup)

function saveChanges() {
  const view = render(<Share />)
  fireEvent.click(view.getByRole('button', { name: 'Save changes' }))
}

describe('saving an existing share', () => {
  it('waits for the update before announcing success or copying the link', async () => {
    let finish!: (value: boolean) => void
    mocks.update.mockReturnValue(new Promise<boolean>(resolve => { finish = resolve }))
    saveChanges()
    expect(mocks.toast).not.toHaveBeenCalled()
    expect(mocks.clipboard).not.toHaveBeenCalled()
    finish(true)
    await waitFor(() => expect(mocks.close).toHaveBeenCalledOnce())
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ status: 'success' }))
    expect(mocks.clipboard).toHaveBeenCalledWith(expect.stringContaining('?share=existing'))
  })

  it('shows an error and keeps the dialog open when the update fails', async () => {
    mocks.update.mockResolvedValue(false)
    saveChanges()
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ status: 'error' })))
    expect(mocks.toast).not.toHaveBeenCalledWith(expect.objectContaining({ status: 'success' }))
    expect(mocks.clipboard).not.toHaveBeenCalled()
    expect(mocks.close).not.toHaveBeenCalled()
  })

  it('reports a clipboard failure after a successful save', async () => {
    mocks.update.mockResolvedValue(true)
    mocks.clipboard.mockRejectedValueOnce(new Error('Clipboard unavailable'))
    saveChanges()
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ status: 'warning' })))
    expect(mocks.close).not.toHaveBeenCalled()
    expect(mocks.toast).not.toHaveBeenCalledWith(expect.objectContaining({ status: 'success' }))
  })
})
