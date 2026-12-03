import { useRef, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  Funcionario,
  FuncionarioComissao,
  FuncionarioProducao,
  NOMES_TIPO,
  parseNumeroInput,
  type TipoFuncionario,
} from '../models/funcionario';

interface CadastroFormProps {
  funcionarios: Funcionario[];
  salvando?: boolean;
  onSalvar: (novo: Funcionario) => Promise<void> | void;
}

const TIPOS: TipoFuncionario[] = ['comum', 'comissao', 'producao'];

export function CadastroForm({
  funcionarios,
  salvando = false,
  onSalvar,
}: CadastroFormProps) {
  const [tipo, setTipo] = useState<TipoFuncionario>('comum');
  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [faltas, setFaltas] = useState('0');
  const [vendas, setVendas] = useState('');
  const [percentual, setPercentual] = useState('');
  const [pecas, setPecas] = useState('');
  const [valorPeca, setValorPeca] = useState('');
  const [erro, setErro] = useState('');

  const nomeInputRef = useRef<HTMLInputElement>(null);

  function selecionarTipo(novoTipo: TipoFuncionario) {
    setTipo(novoTipo);
    setErro('');
  }

  function limparFormulario() {
    setNome('');
    setMatricula('');
    setFaltas('0');
    setVendas('');
    setPercentual('');
    setPecas('');
    setValorPeca('');
    setErro('');
    nomeInputRef.current?.focus();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (salvando) return;

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro('Digite o nome do funcionário.');
      return;
    }
    if (nomeLimpo.length > 120) {
      setErro('O nome pode ter no máximo 120 caracteres.');
      return;
    }

    const matNum = parseNumeroInput(matricula);
    if (!Number.isInteger(matNum) || matNum < 0 || matNum > 9999999) {
      setErro('A matrícula deve ser um número inteiro de até 7 dígitos.');
      return;
    }

    if (funcionarios.some((f) => f.matricula === matNum)) {
      setErro('Essa matrícula já está cadastrada.');
      return;
    }

    const faltasNum = parseNumeroInput(faltas);
    if (!Number.isInteger(faltasNum) || faltasNum < 0 || faltasNum > 30) {
      setErro('As faltas devem ser um número inteiro de 0 a 30.');
      return;
    }

    try {
      if (tipo === 'comissao') {
        const vendasNum = parseNumeroInput(vendas);
        const percNum = parseNumeroInput(percentual);
        if (Number.isNaN(vendasNum)) {
          setErro('Digite o valor das vendas.');
          return;
        }
        if (vendasNum < 0 || vendasNum > 1000000000) {
          setErro('O valor das vendas deve estar entre 0 e 1.000.000.000.');
          return;
        }
        if (Number.isNaN(percNum)) {
          setErro('Digite o percentual de comissão.');
          return;
        }
        if (percNum < 0 || percNum > 1000) {
          setErro('O percentual de comissão deve estar entre 0% e 1000%.');
          return;
        }
        await onSalvar(
          new FuncionarioComissao(nomeLimpo, matNum, faltasNum, vendasNum, percNum),
        );
        limparFormulario();
        return;
      }

      if (tipo === 'producao') {
        const pecasNum = parseNumeroInput(pecas);
        const valorNum = parseNumeroInput(valorPeca);
        if (!Number.isInteger(pecasNum) || pecasNum < 0 || pecasNum > 2147483647) {
          setErro('Digite a quantidade de peças produzidas (número inteiro).');
          return;
        }
        if (Number.isNaN(valorNum)) {
          setErro('Digite o valor por peça.');
          return;
        }
        if (valorNum < 0 || valorNum > 1000000000) {
          setErro('O valor por peça deve estar entre 0 e 1.000.000.000.');
          return;
        }
        await onSalvar(
          new FuncionarioProducao(nomeLimpo, matNum, faltasNum, pecasNum, valorNum),
        );
        limparFormulario();
        return;
      }

      await onSalvar(new Funcionario(nomeLimpo, matNum, faltasNum));
      limparFormulario();
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : 'Não foi possível salvar o funcionário.',
      );
    }
  }

  return (
    <section
      className="bg-white border border-[#e8e8e4] border-t-4 border-t-[#0d0d0d] rounded-[4px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
      aria-labelledby="titulo-cadastro"
    >
      <h2
        id="titulo-cadastro"
        className="m-0 mb-3.5 text-[0.95rem] font-bold uppercase tracking-[0.08em] text-[#0d0d0d] flex items-center"
      >
        <span className="inline-block w-2.5 h-2.5 bg-[#ffc400] mr-2.5 shrink-0" aria-hidden="true" />
        Novo funcionário
      </h2>

      <div
        className="grid grid-cols-3 border border-[#0d0d0d] rounded-[4px] overflow-hidden mb-[18px]"
        role="group"
        aria-label="Tipo de funcionário"
      >
        {TIPOS.map((t, index) => {
          const ativo = tipo === t;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={ativo}
              onClick={() => selecionarTipo(t)}
              className={`py-2.5 px-2 text-[0.88rem] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0 ${
                index < TIPOS.length - 1 ? 'border-r border-[#c9c9c3]' : ''
              } ${
                ativo
                  ? 'bg-[#0d0d0d] text-[#ffc400] font-bold'
                  : 'bg-white text-[#262626] font-normal hover:bg-[#fff4cc]'
              }`}
            >
              {NOMES_TIPO[t]}
            </button>
          );
        })}
      </div>

      {erro && (
        <div
          role="alert"
          className="bg-[#fbe6e6] text-[#c62828] border border-[#c62828]/35 rounded-[4px] px-3 py-2.5 mb-3.5 text-[0.9rem] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{erro}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3.5">
          <label
            htmlFor="campo-nome"
            className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
          >
            Nome
          </label>
          <input
            ref={nomeInputRef}
            id="campo-nome"
            type="text"
            autoComplete="off"
            maxLength={120}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Ana Paula Silva"
            className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3.5">
          <div>
            <label
              htmlFor="campo-matricula"
              className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
            >
              Matrícula
            </label>
            <input
              id="campo-matricula"
              type="text"
              inputMode="numeric"
              value={matricula}
              onChange={(e) => setMatricula(e.target.value)}
              placeholder="Ex.: 1042"
              className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="campo-faltas"
              className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
            >
              Faltas (0 a 30)
            </label>
            <input
              id="campo-faltas"
              type="text"
              inputMode="numeric"
              value={faltas}
              onChange={(e) => setFaltas(e.target.value)}
              className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white tabular-nums"
            />
          </div>
        </div>

        {tipo === 'comissao' && (
          <div className="border-t border-dashed border-[#c9c9c3] pt-3.5 mt-1 mb-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="campo-vendas"
                  className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
                >
                  Valor das vendas (R$)
                </label>
                <input
                  id="campo-vendas"
                  type="text"
                  inputMode="decimal"
                  value={vendas}
                  onChange={(e) => setVendas(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="campo-percentual"
                  className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
                >
                  Comissão (%)
                </label>
                <input
                  id="campo-percentual"
                  type="text"
                  inputMode="decimal"
                  value={percentual}
                  onChange={(e) => setPercentual(e.target.value)}
                  placeholder="0,0"
                  className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {tipo === 'producao' && (
          <div className="border-t border-dashed border-[#c9c9c3] pt-3.5 mt-1 mb-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="campo-pecas"
                  className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
                >
                  Peças produzidas
                </label>
                <input
                  id="campo-pecas"
                  type="text"
                  inputMode="numeric"
                  value={pecas}
                  onChange={(e) => setPecas(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="campo-valor-peca"
                  className="block text-[0.8rem] text-[#6f6f69] mb-1 font-semibold tracking-[0.02em]"
                >
                  Valor por peça (R$)
                </label>
                <input
                  id="campo-valor-peca"
                  type="text"
                  inputMode="decimal"
                  value={valorPeca}
                  onChange={(e) => setValorPeca(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-2.5 py-[9px] text-[0.95rem] text-[#262626] border border-[#c9c9c3] rounded-[4px] bg-white tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2.5 mt-1.5">
          <button
            type="submit"
            disabled={salvando}
            className="flex-1 font-bold cursor-pointer px-4 py-2.5 rounded-[4px] border border-[#0d0d0d] bg-[#ffc400] text-[#0d0d0d] hover:bg-[#0d0d0d] hover:text-[#ffc400] disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            {salvando ? 'Salvando...' : 'Calcular e salvar'}
          </button>
          <button
            type="button"
            onClick={limparFormulario}
            className="font-bold cursor-pointer px-4 py-2.5 rounded-[4px] border border-[#c9c9c3] bg-white text-[#262626] hover:bg-[#f6f6f4] hover:border-[#0d0d0d] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Limpar
          </button>
        </div>
      </form>
    </section>
  );
}
