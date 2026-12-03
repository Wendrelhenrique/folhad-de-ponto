import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  textoConfirmar: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function ConfirmModal({
  aberto,
  titulo,
  mensagem,
  textoConfirmar,
  onConfirmar,
  onCancelar,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!aberto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancelar();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [aberto, onCancelar]);

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      onClick={onCancelar}
    >
      <div
        className="w-full max-w-md bg-white border border-[#e8e8e4] border-t-4 border-t-[#c62828] rounded-[4px] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="p-2 bg-[#fbe6e6] text-[#c62828] rounded-[4px] shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="modal-titulo" className="text-base font-bold text-[#0d0d0d] m-0">
              {titulo}
            </h3>
            <p className="mt-1.5 text-sm text-[#6f6f69] m-0 leading-relaxed">{mensagem}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancelar}
            className="px-4 py-2 text-sm font-bold rounded-[4px] bg-white text-[#262626] border border-[#c9c9c3] hover:bg-[#f6f6f4] hover:border-[#0d0d0d] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className="px-4 py-2 text-sm font-bold rounded-[4px] bg-[#c62828] text-white border border-[#c62828] hover:bg-[#a61d1d] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
