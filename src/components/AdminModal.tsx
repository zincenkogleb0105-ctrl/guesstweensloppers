import { useState } from 'react';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onError: () => void;
}

export function AdminModal({ open, onClose, onSuccess, onError }: AdminModalProps) {
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '4710') {
      setPassword('');
      setErrorMsg('');
      onSuccess();
    } else {
      setErrorMsg('Неверный пароль!');
      onError();
    }
  };

  const handleClose = () => {
    setPassword('');
    setErrorMsg('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ color: '#f87171', fontSize: '18px' }}>🔐 Пароль Админки</h3>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            className="modal-input"
            placeholder="Введи код..."
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            autoFocus
          />
          {errorMsg && (
            <div style={{ color: '#f87171', fontSize: '12px', marginBottom: '10px' }}>
              {errorMsg}
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button type="submit" className="btn btn-g">
              Войти
            </button>
            <button type="button" className="btn" style={{ background: '#334155', color: '#fff' }} onClick={handleClose}>
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
