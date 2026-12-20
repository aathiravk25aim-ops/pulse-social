import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

// Lightweight toast system: toast('Saved'), toast('Oops', 'error')
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);

  const toast = useCallback((message, type = 'info') => {
    const key = ++id.current;
    setItems((l) => [...l.filter((x) => x.message !== message).slice(-1), { key, message, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.key !== key)), 3600);
  }, []);

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (<div key={t.key} className={`toast toast-${t.type}`}>{t.message}</div>))}
      </div>
    </ToastCtx.Provider>
  );
}
