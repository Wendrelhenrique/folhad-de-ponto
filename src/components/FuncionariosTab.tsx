import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, Search, Trash2, Upload, X } from 'lucide-react';
import {
  Banco,
  Funcionario,
  NOMES_TIPO,
  formatarMatricula,
  formatarMoeda,
  type TipoFuncionario,
} from '../models/funcionario';

interface FuncionariosTabProps {
  funcionarios: Funcionario[];
  carregando?: boolean;
  selecionada: number | null;
  onSelecionar: (matricula: number) => void;
  onRemover: (matricula: number) => Promise<void> | void;
  onImportar: (
    importados: Funcionario[],
  ) => Promise<{ adicionados: number; ignorados: number }> | { adicionados: number; ignorados: number };
  onPedirApagarTodos: () => void;
}

const ESTILO_ETIQUETA: Record<TipoFuncionario, string> = {
  comum: 'bg-[#e8e8e4] text-[#262626]',
  comissao: 'bg-[#ffc400] text-[#0d0d0d]',
  producao: 'bg-[#0d0d0d] text-[#ffc400]',
};

export function FuncionariosTab({
  funcionarios,
  carregando = false,
  selecionada,
  onSelecionar,
  onRemover,
  onImportar,
  onPedirApagarTodos,
}: FuncionariosTabProps) {
  const [busca, setBusca] = useState('');
  const [avisoCsv, setAvisoCsv] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return funcionarios;
    return funcionarios.filter((f) => {
      const mat = formatarMatricula(f.matricula);
      const tipoNome = NOMES_TIPO[f.tipo].toLowerCase();
      return (
        f.nome.toLowerCase().includes(q) ||
        mat.includes(q) ||
        tipoNome.includes(q)
      );
    });
  }, [funcionarios, busca]);

  const totalFolha = useMemo(
    () => filtrados.reduce((acc, f) => acc + f.salarioFinal, 0),
    [filtrados],
  );

  function exportarJson() {
    const dados = JSON.stringify(
      funcionarios.map((f) => ({
        ...Banco.serializar(f),
        salarioFinal: Number(f.salarioFinal.toFixed(2)),
      })),
      null,
      2,
    );
    baixarArquivo(dados, 'funcionarios.json', 'application/json');
  }

  function exportarCsv() {
    const csv = Banco.exportarCsv(funcionarios);
    baixarArquivo(csv, 'funcionarios.csv', 'text/csv;charset=utf-8');
  }

  function baixarArquivo(conteudo: string, nomeArquivo: string, mime: string) {
    const url = URL.createObjectURL(new Blob([conteudo], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleArquivoCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const texto = typeof reader.result === 'string' ? reader.result : '';
      const lidos = Banco.importarCsv(texto);
      if (lidos.length === 0) {
        setAvisoCsv('Nenhum registro válido encontrado no arquivo CSV.');
      } else {
        const { adicionados, ignorados } = await onImportar(lidos);
        setAvisoCsv(
          ignorados > 0
            ? `${adicionados} funcionário(s) importado(s); ${ignorados} matrícula(s) duplicada(s) ignorada(s).`
            : `${adicionados} funcionário(s) importado(s) de ${file.name}.`,
        );
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-[#6f6f69] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, matrícula ou tipo..."
            aria-label="Buscar funcionários"
            className="w-full pl-8 pr-3 py-[7px] text-[0.88rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleArquivoCsv}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 font-bold cursor-pointer px-3 py-[7px] text-[0.84rem] rounded-[4px] border border-[#c9c9c3] bg-white text-[#262626] hover:bg-[#f6f6f4] hover:border-[#0d0d0d] transition-colors duration-150 whitespace-nowrap shrink-0"
            title="Importar funcionarios.csv gerado pelo Main.java"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Importar CSV
          </button>

          <button
            type="button"
            onClick={exportarCsv}
            disabled={funcionarios.length === 0}
            className="inline-flex items-center gap-1.5 font-bold cursor-pointer px-3 py-[7px] text-[0.84rem] rounded-[4px] border border-[#c9c9c3] bg-white text-[#262626] hover:bg-[#f6f6f4] hover:border-[#0d0d0d] disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0"
            title="Exportar funcionarios.csv compatível com Main.java"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={exportarJson}
            disabled={funcionarios.length === 0}
            className="inline-flex items-center gap-1.5 font-bold cursor-pointer px-3 py-[7px] text-[0.84rem] rounded-[4px] border border-[#c9c9c3] bg-white text-[#262626] hover:bg-[#f6f6f4] hover:border-[#0d0d0d] disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Exportar JSON
          </button>

          {selecionada !== null && (
            <button
              type="button"
              onClick={() => void onRemover(selecionada)}
              className="inline-flex items-center gap-1.5 font-bold cursor-pointer px-3 py-[7px] text-[0.84rem] rounded-[4px] border border-[#c62828] bg-white text-[#c62828] hover:bg-[#fbe6e6] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Remover selecionado
            </button>
          )}

          <button
            type="button"
            onClick={onPedirApagarTodos}
            disabled={funcionarios.length === 0}
            className="font-bold cursor-pointer px-3 py-[7px] text-[0.84rem] rounded-[4px] border border-[#c62828] bg-white text-[#c62828] hover:bg-[#fbe6e6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Apagar todos
          </button>
        </div>
      </div>

      {avisoCsv && (
        <div className="mb-3 px-3 py-2 bg-[#fff4cc] border border-[#e0a800] rounded-[4px] text-[0.86rem] text-[#0d0d0d] flex items-center justify-between gap-3">
          <span>{avisoCsv}</span>
          <button
            type="button"
            onClick={() => setAvisoCsv('')}
            aria-label="Fechar aviso"
            className="p-0.5 text-[#262626] hover:text-[#0d0d0d] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {carregando ? (
        <div className="border border-[#e8e8e4] rounded-[4px] overflow-hidden">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-10 border-b border-[#e8e8e4] last:border-b-0 bg-[#f6f6f4]/70 animate-pulse"
            />
          ))}
        </div>
      ) : funcionarios.length === 0 ? (
        <div className="text-[#6f6f69] border border-dashed border-[#c9c9c3] rounded-[4px] py-7 px-4 text-center text-[0.95rem]">
          Nenhum funcionário salvo. Preencha o formulário e clique em “Calcular e salvar”.
        </div>
      ) : filtrados.length === 0 ? (
        <div className="text-[#6f6f69] border border-dashed border-[#c9c9c3] rounded-[4px] py-7 px-4 text-center text-[0.95rem]">
          Nenhum funcionário encontrado para “{busca}”.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e8e8e4] rounded-[4px]">
          <table className="w-full border-collapse text-[0.92rem]">
            <thead>
              <tr className="bg-[#0d0d0d] text-[#ffc400]">
                <th className="p-2.5 text-left font-bold text-[0.78rem] uppercase tracking-[0.06em] whitespace-nowrap">
                  Tipo
                </th>
                <th className="p-2.5 text-left font-bold text-[0.78rem] uppercase tracking-[0.06em] whitespace-nowrap">
                  Nome
                </th>
                <th className="p-2.5 text-right font-bold text-[0.78rem] uppercase tracking-[0.06em] whitespace-nowrap">
                  Matrícula
                </th>
                <th className="p-2.5 text-right font-bold text-[0.78rem] uppercase tracking-[0.06em] whitespace-nowrap">
                  Faltas
                </th>
                <th className="p-2.5 text-right font-bold text-[0.78rem] uppercase tracking-[0.06em] whitespace-nowrap">
                  Salário final
                </th>
                <th className="p-2.5 w-10" aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {filtrados.map((f) => {
                const ativa = f.matricula === selecionada;
                return (
                  <tr
                    key={f.matricula}
                    onClick={() => onSelecionar(f.matricula)}
                    className={`cursor-pointer border-b border-[#e8e8e4] transition-colors duration-100 ${
                      ativa ? 'bg-[#fff4cc]' : 'bg-white hover:bg-[#fff4cc]/70'
                    }`}
                  >
                    <td className="p-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-[4px] text-[0.75rem] font-bold ${
                          ESTILO_ETIQUETA[f.tipo]
                        }`}
                      >
                        {NOMES_TIPO[f.tipo]}
                      </span>
                    </td>
                    <td className="p-2.5 whitespace-nowrap font-medium text-[#262626]">
                      {f.nome}
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap tabular-nums text-[#262626]">
                      {formatarMatricula(f.matricula)}
                    </td>
                    <td
                      className={`p-2.5 text-right whitespace-nowrap tabular-nums ${
                        f.faltas > 0 ? 'text-[#c62828] font-semibold' : 'text-[#262626]'
                      }`}
                    >
                      {f.faltas}
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap tabular-nums font-semibold text-[#0d0d0d]">
                      {formatarMoeda(f.salarioFinal)}
                    </td>
                    <td className="p-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onRemover(f.matricula);
                        }}
                        aria-label={`Remover ${f.nome}`}
                        title="Remover"
                        className="border border-transparent bg-transparent text-[#c62828] text-base leading-none px-2 py-1 rounded-[4px] cursor-pointer hover:bg-[#fbe6e6] hover:border-[#c62828] transition-colors duration-100"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#f6f6f4] border-t-2 border-[#0d0d0d] font-bold text-[#0d0d0d]">
                <td colSpan={4} className="p-2.5 whitespace-nowrap">
                  Total da folha ({filtrados.length}{' '}
                  {filtrados.length === 1 ? 'funcionário' : 'funcionários'})
                </td>
                <td className="p-2.5 text-right whitespace-nowrap tabular-nums">
                  {formatarMoeda(totalFolha)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
