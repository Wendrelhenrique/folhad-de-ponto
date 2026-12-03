import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Funcionario,
  FuncionarioComissao,
  FuncionarioProducao,
  formatarMatricula,
  type TipoFuncionario,
} from '../models/funcionario';

const COLECAO = 'funcionarios';

export const LIMITES_SCHEMA = {
  NOME_MIN: 1,
  NOME_MAX: 120,
  MATRICULA_MIN: 0,
  MATRICULA_MAX: 9999999,
  FALTAS_MIN: 0,
  FALTAS_MAX: 30,
  VALOR_MAX: 1000000000,
  PERCENTUAL_MAX: 1000,
  PECAS_MAX: 2147483647,
  OWNER_ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

function docIdParaFuncionario(ownerId: string, matricula: number): string {
  return `${ownerId}_${formatarMatricula(matricula)}`;
}

function construirPayloadFirestore(ownerId: string, f: Funcionario) {
  if (!LIMITES_SCHEMA.OWNER_ID_PATTERN.test(ownerId) || ownerId.length > 128) {
    throw new Error('Identificador de usuário inválido.');
  }

  const nome = f.nome.trim().slice(0, LIMITES_SCHEMA.NOME_MAX);
  if (nome.length < LIMITES_SCHEMA.NOME_MIN) {
    throw new Error('Nome inválido.');
  }

  const matricula = Math.trunc(f.matricula);
  const faltas = Math.trunc(f.faltas);

  const base = {
    ownerId,
    tipo: f.tipo,
    nome,
    matricula,
    faltas,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (f instanceof FuncionarioComissao) {
    return {
      ...base,
      valorVendas: Math.min(Math.max(f.valorVendas, 0), LIMITES_SCHEMA.VALOR_MAX),
      percentual: Math.min(Math.max(f.percentual, 0), LIMITES_SCHEMA.PERCENTUAL_MAX),
    };
  }

  if (f instanceof FuncionarioProducao) {
    return {
      ...base,
      quantidadeDePecas: Math.min(
        Math.max(Math.trunc(f.quantidadeDePecas), 0),
        LIMITES_SCHEMA.PECAS_MAX,
      ),
      valorPorPecas: Math.min(Math.max(f.valorPorPecas, 0), LIMITES_SCHEMA.VALOR_MAX),
    };
  }

  return base;
}

interface DocumentoFirestore {
  tipo?: TipoFuncionario;
  nome?: string;
  matricula?: number;
  faltas?: number;
  valorVendas?: number;
  percentual?: number;
  quantidadeDePecas?: number;
  valorPorPecas?: number;
}

function reconstruirDeDocumento(data: DocumentoFirestore): Funcionario | null {
  if (!data || typeof data.nome !== 'string' || typeof data.matricula !== 'number') {
    return null;
  }
  const faltas = typeof data.faltas === 'number' ? data.faltas : 0;

  if (data.tipo === 'comissao') {
    return new FuncionarioComissao(
      data.nome,
      data.matricula,
      faltas,
      Number(data.valorVendas ?? 0),
      Number(data.percentual ?? 0),
    );
  }

  if (data.tipo === 'producao') {
    return new FuncionarioProducao(
      data.nome,
      data.matricula,
      faltas,
      Number(data.quantidadeDePecas ?? 0),
      Number(data.valorPorPecas ?? 0),
    );
  }

  return new Funcionario(data.nome, data.matricula, faltas);
}

export function observarFuncionariosFirestore(
  ownerId: string,
  onDados: (lista: Funcionario[]) => void,
  onErroAsync: (error: Error) => void,
): Unsubscribe {
  const q = query(collection(db, COLECAO), where('ownerId', '==', ownerId));

  return onSnapshot(
    q,
    (snapshot) => {
      const lista: Funcionario[] = [];
      for (const item of snapshot.docs) {
        const reconstruido = reconstruirDeDocumento(item.data() as DocumentoFirestore);
        if (reconstruido) lista.push(reconstruido);
      }
      lista.sort((a, b) => a.matricula - b.matricula);
      onDados(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLECAO);
      } catch (wrapped) {
        onErroAsync(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function salvarFuncionarioFirestore(
  ownerId: string,
  funcionario: Funcionario,
): Promise<void> {
  const id = docIdParaFuncionario(ownerId, funcionario.matricula);
  const path = `${COLECAO}/${id}`;
  try {
    const payload = construirPayloadFirestore(ownerId, funcionario);
    await setDoc(doc(db, COLECAO, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function salvarVariosFuncionariosFirestore(
  ownerId: string,
  lista: Funcionario[],
): Promise<void> {
  const TAMANHO_LOTE = 400;
  for (let i = 0; i < lista.length; i += TAMANHO_LOTE) {
    const fatia = lista.slice(i, i + TAMANHO_LOTE);
    const batch = writeBatch(db);
    for (const funcionario of fatia) {
      const id = docIdParaFuncionario(ownerId, funcionario.matricula);
      const payload = construirPayloadFirestore(ownerId, funcionario);
      batch.set(doc(db, COLECAO, id), payload);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, COLECAO);
    }
  }
}

export async function removerFuncionarioFirestore(
  ownerId: string,
  matricula: number,
): Promise<void> {
  const id = docIdParaFuncionario(ownerId, matricula);
  const path = `${COLECAO}/${id}`;
  try {
    await deleteDoc(doc(db, COLECAO, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function apagarTodosFuncionariosFirestore(
  ownerId: string,
  matriculas: number[],
): Promise<void> {
  const TAMANHO_LOTE = 400;
  for (let i = 0; i < matriculas.length; i += TAMANHO_LOTE) {
    const fatia = matriculas.slice(i, i + TAMANHO_LOTE);
    const batch = writeBatch(db);
    for (const matricula of fatia) {
      const id = docIdParaFuncionario(ownerId, matricula);
      batch.delete(doc(db, COLECAO, id));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, COLECAO);
    }
  }
}
