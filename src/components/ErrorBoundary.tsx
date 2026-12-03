import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado na aplicação.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FolhaPro ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let detalhe = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
        if (parsed.error) {
          detalhe = `Operação "${parsed.operationType ?? 'desconhecida'}" em "${parsed.path ?? '-'}" falhou: ${parsed.error}`;
        }
      } catch {
        // Mensagem de erro comum
      }

      return (
        <div className="min-h-screen bg-[#f6f6f4] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#e8e8e4] border-t-4 border-t-[#c62828] rounded-[4px] p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#fbe6e6] text-[#c62828] rounded-[4px] shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="m-0 text-lg font-bold text-[#0d0d0d]">
                  Não foi possível concluir a operação
                </h1>
                <p className="mt-2 text-sm text-[#6f6f69] break-words">{detalhe}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-bold rounded-[4px] border border-[#0d0d0d] bg-[#ffc400] text-[#0d0d0d] hover:bg-[#0d0d0d] hover:text-[#ffc400] cursor-pointer transition-colors duration-150"
              >
                Recarregar aplicação
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
