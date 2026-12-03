import { Funcionario, formatarMoeda } from '../models/funcionario';

interface ResumoTabProps {
  funcionarios: Funcionario[];
}

export function ResumoTab({ funcionarios }: ResumoTabProps) {
  const total = funcionarios.length;
  const budget = funcionarios.reduce((soma, f) => soma + f.salarioFinal, 0);
  const media = total > 0 ? budget / total : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="border border-[#c9c9c3] border-t-4 border-t-[#0d0d0d] rounded-[4px] p-4 bg-[#f6f6f4]">
        <span className="block text-[#6f6f69] text-[0.85rem] mb-1.5">
          Colaboradores cadastrados
        </span>
        <strong className="text-[1.6rem] font-bold font-mono-num tracking-[-0.02em] text-[#0d0d0d]">
          {total}
        </strong>
      </div>

      <div className="border border-[#0d0d0d] border-t-4 border-t-[#ffc400] rounded-[4px] p-4 bg-[#0d0d0d]">
        <span className="block text-[#c9c9c3] text-[0.85rem] mb-1.5">
          Orçamento necessário para a folha
        </span>
        <strong className="text-[1.6rem] font-bold font-mono-num tracking-[-0.02em] text-[#ffc400]">
          {formatarMoeda(budget)}
        </strong>
      </div>

      <div className="border border-[#c9c9c3] border-t-4 border-t-[#0d0d0d] rounded-[4px] p-4 bg-[#f6f6f4]">
        <span className="block text-[#6f6f69] text-[0.85rem] mb-1.5">
          Salário médio por funcionário
        </span>
        <strong className="text-[1.6rem] font-bold font-mono-num tracking-[-0.02em] text-[#0d0d0d]">
          {formatarMoeda(media)}
        </strong>
      </div>
    </div>
  );
}
