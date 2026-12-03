export type TipoFuncionario = 'comum' | 'comissao' | 'producao';

export const SALARIO_BASE = 2000.0;

export const NOMES_TIPO: Record<TipoFuncionario, string> = {
  comum: 'Comum',
  comissao: 'Comissão',
  producao: 'Produção',
};

export const TITULOS_TIPO: Record<TipoFuncionario, string> = {
  comum: 'Funcionário comum',
  comissao: 'Funcionário com comissão',
  producao: 'Funcionário de produção',
};

export class Funcionario {
  nome: string;
  matricula: number;
  salario: number = SALARIO_BASE;
  faltas: number;

  constructor(nome: string, matricula: number, faltas: number) {
    this.nome = nome;
    this.matricula = matricula;
    this.faltas = faltas;
  }

  static calcularSalarioFinal(salario: number, faltas: number): number {
    return salario - (salario / 30) * faltas;
  }

  get tipo(): TipoFuncionario {
    return 'comum';
  }

  get beneficio(): string {
    return 'Não possui';
  }

  get extra(): number {
    return 0;
  }

  get salarioFinal(): number {
    return Funcionario.calcularSalarioFinal(this.salario, this.faltas);
  }
}

export class FuncionarioComissao extends Funcionario {
  valorVendas: number;
  percentual: number;

  constructor(
    nome: string,
    matricula: number,
    faltas: number,
    valorVendas: number,
    percentual: number,
  ) {
    super(nome, matricula, faltas);
    this.valorVendas = valorVendas;
    this.percentual = percentual;
  }

  static calcularComissao(valorVendas: number, percentual: number): number {
    return valorVendas * (percentual / 100);
  }

  static calcularSalarioComisionado(extraPercentual: number, faltas: number): number {
    const salario = SALARIO_BASE;
    return Funcionario.calcularSalarioFinal(salario, faltas) + extraPercentual;
  }

  override get tipo(): TipoFuncionario {
    return 'comissao';
  }

  override get beneficio(): string {
    return 'Comissão';
  }

  override get extra(): number {
    return FuncionarioComissao.calcularComissao(this.valorVendas, this.percentual);
  }

  override get salarioFinal(): number {
    return FuncionarioComissao.calcularSalarioComisionado(this.extra, this.faltas);
  }
}

export class FuncionarioProducao extends Funcionario {
  quantidadeDePecas: number;
  valorPorPecas: number;

  constructor(
    nome: string,
    matricula: number,
    faltas: number,
    quantidadeDePecas: number,
    valorPorPecas: number,
  ) {
    super(nome, matricula, faltas);
    this.quantidadeDePecas = quantidadeDePecas;
    this.valorPorPecas = valorPorPecas;
  }

  static calcularProdutividade(valorPorPecas: number, quantidadeDePecas: number): number {
    return valorPorPecas * quantidadeDePecas;
  }

  static calcularSalarioProducao(
    extraProdutividade: number,
    salario: number,
    faltas: number,
  ): number {
    return Funcionario.calcularSalarioFinal(salario, faltas) + extraProdutividade;
  }

  override get tipo(): TipoFuncionario {
    return 'producao';
  }

  override get beneficio(): string {
    return 'Produtividade';
  }

  override get extra(): number {
    return FuncionarioProducao.calcularProdutividade(
      this.valorPorPecas,
      this.quantidadeDePecas,
    );
  }

  override get salarioFinal(): number {
    return FuncionarioProducao.calcularSalarioProducao(
      this.extra,
      this.salario,
      this.faltas,
    );
  }
}

export interface FuncionarioSerializado {
  tipo: TipoFuncionario;
  nome: string;
  matricula: number;
  faltas: number;
  valorVendas?: number;
  percentual?: number;
  quantidadeDePecas?: number;
  valorPorPecas?: number;
}

const CHAVE_STORAGE = 'sistema-funcionarios-v1';

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatarPercentual(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    maximumFractionDigits: 2,
  });
}

export function formatarMatricula(matricula: number): string {
  return Math.trunc(matricula).toString();
}

export function parseNumeroInput(texto: string): number {
  const limpo = texto.trim().replace(',', '.');
  if (!limpo) return Number.NaN;
  const valor = Number(limpo);
  return Number.isFinite(valor) ? valor : Number.NaN;
}

export const Banco = {
  carregar(): Funcionario[] {
    try {
      const raw = localStorage.getItem(CHAVE_STORAGE);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as FuncionarioSerializado[];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(Banco.reconstruir);
    } catch {
      return [];
    }
  },

  salvar(lista: Funcionario[]): void {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(lista.map(Banco.serializar)));
  },

  serializar(f: Funcionario): FuncionarioSerializado {
    const base: FuncionarioSerializado = {
      tipo: f.tipo,
      nome: f.nome,
      matricula: f.matricula,
      faltas: f.faltas,
    };
    if (f instanceof FuncionarioComissao) {
      base.valorVendas = f.valorVendas;
      base.percentual = f.percentual;
    } else if (f instanceof FuncionarioProducao) {
      base.quantidadeDePecas = f.quantidadeDePecas;
      base.valorPorPecas = f.valorPorPecas;
    }
    return base;
  },

  reconstruir(d: FuncionarioSerializado): Funcionario {
    if (d.tipo === 'comissao') {
      return new FuncionarioComissao(
        d.nome,
        Number(d.matricula),
        Number(d.faltas),
        Number(d.valorVendas ?? 0),
        Number(d.percentual ?? 0),
      );
    }
    if (d.tipo === 'producao') {
      return new FuncionarioProducao(
        d.nome,
        Number(d.matricula),
        Number(d.faltas),
        Number(d.quantidadeDePecas ?? 0),
        Number(d.valorPorPecas ?? 0),
      );
    }
    return new Funcionario(d.nome, Number(d.matricula), Number(d.faltas));
  },

  /** Serializa no mesmo formato `funcionarios.csv` (separado por `;`) do Main.java */
  exportarCsv(lista: Funcionario[]): string {
    return lista
      .map((f) => {
        const base = `${f.tipo};${f.nome.replace(/;/g, ',')};${formatarMatricula(f.matricula)};${f.faltas}`;
        if (f instanceof FuncionarioComissao) {
          return `${base};${f.valorVendas};${f.percentual}`;
        }
        if (f instanceof FuncionarioProducao) {
          return `${base};${f.quantidadeDePecas};${f.valorPorPecas}`;
        }
        return base;
      })
      .join('\n');
  },

  /** Lê o conteúdo de `funcionarios.csv` gerado pelo Main.java */
  importarCsv(conteudo: string): Funcionario[] {
    const lista: Funcionario[] = [];
    const linhas = conteudo.split(/\r?\n/);

    for (const linha of linhas) {
      if (!linha.trim()) continue;
      const p = linha.split(';');
      if (p.length < 4) continue;

      const tipo = p[0].trim();
      const nome = p[1].trim();
      const matricula = Number.parseFloat(p[2]);
      const faltas = Number.parseInt(p[3], 10);

      if (
        !nome ||
        !Number.isInteger(matricula) ||
        matricula < 0 ||
        matricula > 9999999 ||
        !Number.isInteger(faltas) ||
        faltas < 0 ||
        faltas > 30
      ) {
        continue;
      }

      if (tipo === 'comissao' && p.length >= 6) {
        const vendas = Number.parseFloat(p[4]);
        const perc = Number.parseFloat(p[5]);
        if (Number.isFinite(vendas) && vendas >= 0 && Number.isFinite(perc) && perc >= 0) {
          lista.push(new FuncionarioComissao(nome, matricula, faltas, vendas, perc));
        }
      } else if (tipo === 'producao' && p.length >= 6) {
        const pecas = Number.parseInt(p[4], 10);
        const valorPeca = Number.parseFloat(p[5]);
        if (Number.isInteger(pecas) && pecas >= 0 && Number.isFinite(valorPeca) && valorPeca >= 0) {
          lista.push(new FuncionarioProducao(nome, matricula, faltas, pecas, valorPeca));
        }
      } else if (tipo === 'comum') {
        lista.push(new Funcionario(nome, matricula, faltas));
      }
    }

    return lista;
  },
};
