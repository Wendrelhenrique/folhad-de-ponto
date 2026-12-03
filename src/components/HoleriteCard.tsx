import {
  Funcionario,
  FuncionarioComissao,
  FuncionarioProducao,
  TITULOS_TIPO,
  formatarMatricula,
  formatarMoeda,
  formatarPercentual,
} from '../models/funcionario';

interface HoleriteCardProps {
  funcionario: Funcionario | null;
}

export function HoleriteCard({ funcionario }: HoleriteCardProps) {
  const desconto = funcionario ? (funcionario.salario / 30) * funcionario.faltas : 0;

  return (
    <section
      className="bg-white border border-[#e8e8e4] border-t-4 border-t-[#0d0d0d] rounded-[4px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
      aria-labelledby="titulo-resultado"
    >
      <h2
        id="titulo-resultado"
        className="m-0 mb-3.5 text-[0.95rem] font-bold uppercase tracking-[0.08em] text-[#0d0d0d] flex items-center"
      >
        <span className="inline-block w-2.5 h-2.5 bg-[#ffc400] mr-2.5 shrink-0" aria-hidden="true" />
        Resultado
      </h2>

      {!funcionario ? (
        <div className="text-[#6f6f69] border border-dashed border-[#c9c9c3] rounded-[4px] py-7 px-4 text-center text-[0.95rem]">
          O cálculo do salário aparece aqui depois que você salvar um funcionário.
        </div>
      ) : (
        <div className="border-2 border-[#0d0d0d] rounded-[4px] overflow-hidden bg-white">
          <div className="bg-[#0d0d0d] text-[#ffc400] px-4 py-2.5 flex justify-between items-center font-bold gap-3">
            <span>{TITULOS_TIPO[funcionario.tipo]}</span>
            <span className="font-normal text-[#c9c9c3] text-[0.85rem] tabular-nums whitespace-nowrap">
              Matrícula {formatarMatricula(funcionario.matricula)}
            </span>
          </div>

          <dl className="m-0 px-4 py-1">
            <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
              <dt className="text-[#6f6f69]">Nome</dt>
              <dd className="m-0 font-semibold text-[#262626] text-right">{funcionario.nome}</dd>
            </div>

            <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
              <dt className="text-[#6f6f69]">Salário base</dt>
              <dd className="m-0 font-semibold text-[#262626] text-right tabular-nums">
                {formatarMoeda(funcionario.salario)}
              </dd>
            </div>

            <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
              <dt className="text-[#6f6f69]">Faltas ({funcionario.faltas})</dt>
              <dd className="m-0 font-semibold text-[#c62828] text-right tabular-nums">
                − {formatarMoeda(desconto)}
              </dd>
            </div>

            {funcionario instanceof FuncionarioComissao && (
              <>
                <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                  <dt className="text-[#6f6f69]">Vendas</dt>
                  <dd className="m-0 font-semibold text-[#262626] text-right tabular-nums">
                    {formatarMoeda(funcionario.valorVendas)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                  <dt className="text-[#6f6f69]">
                    Comissão ({formatarPercentual(funcionario.percentual)}%)
                  </dt>
                  <dd className="m-0 font-semibold text-[#7a5600] text-right tabular-nums">
                    + {formatarMoeda(funcionario.extra)}
                  </dd>
                </div>
              </>
            )}

            {funcionario instanceof FuncionarioProducao && (
              <>
                <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                  <dt className="text-[#6f6f69]">Peças × valor</dt>
                  <dd className="m-0 font-semibold text-[#262626] text-right tabular-nums">
                    {funcionario.quantidadeDePecas} × {formatarMoeda(funcionario.valorPorPecas)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2 border-b border-[#e8e8e4]">
                  <dt className="text-[#6f6f69]">Produtividade</dt>
                  <dd className="m-0 font-semibold text-[#7a5600] text-right tabular-nums">
                    + {formatarMoeda(funcionario.extra)}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <div className="bg-[#0d0d0d] border-t-4 border-[#ffc400] flex justify-between items-baseline px-4 py-3.5 gap-3">
            <span className="text-[#c9c9c3] uppercase tracking-[0.08em] text-[0.85rem]">
              Salário final
            </span>
            <strong className="text-[1.9rem] text-[#ffc400] font-mono-num tracking-[-0.02em]">
              {formatarMoeda(funcionario.salarioFinal)}
            </strong>
          </div>
        </div>
      )}
    </section>
  );
}
