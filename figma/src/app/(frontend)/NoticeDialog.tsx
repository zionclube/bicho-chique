'use client'

export function NoticeDialog({
  title,
  message,
  onClose,
}: {
  title: string
  message: string
  onClose: () => void
}) {
  return (
    <div className="modal-backdrop notice-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal notice-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Agendamento</p>
        <h2 id="notice-title">{title}</h2>
        <p className="notice-copy">{message}</p>
        <button className="primary-button" type="button" onClick={onClose}>
          Entendi
        </button>
      </div>
    </div>
  )
}
