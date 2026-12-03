import {
  Funcionario,
  TITULOS_TIPO,
  formatarMatricula,
  formatarMoeda,
} from '../models/funcionario';

interface FolhaPontoTabProps {
  funcionarios: Funcionario[];
  selecionada: number | null;
  onSelecionar: (matricula: number) => void;
}

export function FolhaPontoTab({
  funcionarios,
  selecionada,
  onSelecionar,
}: FolhaPontoTabProps) {
  if (funcionarios.length === 0) {
    return (
      <div className="text-[#6f6f69] border border-dashed border-[#c9c9c3] rounded-[4px] py-7 px-4 text-center text-[0.95rem]">
        Nenhum funcionário salvo. Preencha o formulário e clique em “Calcular e salvar”.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {funcionarios.map((f) => {
        const ativa = f.matricula === selecionada;
        const rotuloAdicional =
          f.tipo === 'comissao'
            ? 'Valor da comissão'
            : f.tipo === 'producao'
              ? 'Valor da produtividade'
              : 'Valor adicional';

        return (
          <article
            key={f.matricula}
            onClick={() => onSelecionar(f.matricula)}
            className={`border rounded-[4px] overflow-hidden bg-white cursor-pointer transition-colors duration-150 ${
              ativa
                ? 'border-[#0d0d0d] ring-2 ring-[#ffc400]'
                : 'border-[#c9c9c3] hover:border-[#0d0d0d]'
            }`}
          >
            <header className="bg-[#0d0d0d] text-white border-b-[3px] border-[#ffc400] px-3.5 py-2.5 flex justify-between items-center gap-2 text-[0.95rem] font-bold">
              <span className="truncate">{f.nome}</span>
              <span className="text-[#ffc400] font-normal tabular-nums whitespace-nowrap shrink-0">
                Mat. {formatarMatricula(f.matricula)}
              </span>
            </header>

            <dl className="m-0 px-3.5 pt-0.5 pb-2 text-[0.9rem]">
              <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                <dt className="text-[#6f6f69]">Tipo</dt>
                <dd className="m-0 font-semibold text-[#262626] text-right">
                  {TITULOS_TIPO[f.tipo]}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                <dt className="text-[#6f6f69]">Salário base</dt>
                <dd className="m-0 font-semibold text-[#262626] text-right tabular-nums">
                  {formatarMoeda(f.salario)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                <dt className="text-[#6f6f69]">Benefício adicional</dt>
                <dd className="m-0 font-semibold text-[#262626] text-right">
                  {f.beneficio}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                <dt className="text-[#6f6f69]">{rotuloAdicional}</dt>
                <dd className="m-0 font-semibold text-[#7a5600] text-right tabular-nums">
                  {formatarMoeda(f.extra)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-[#6f6f69]">Faltas</dt>
                <dd
                  className={`m-0 font-semibold text-right tabular-nums ${
                    f.faltas > 0 ? 'text-[#c62828]' : 'text-[#262626]'
                  }`}
                >
                  {f.faltas}
                </dd>
              </div>
            </dl>
          </article>
        );
      })}
    </div>
  );
}
