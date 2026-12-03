/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Cloud, LogIn } from 'lucide-react';
import { CadastroForm } from './components/CadastroForm';
import { ConfirmModal } from './components/ConfirmModal';
import { FolhaPontoTab } from './components/FolhaPontoTab';
import { FuncionariosTab } from './components/FuncionariosTab';
import { Header } from './components/Header';
import { HoleriteCard } from './components/HoleriteCard';
import { ResumoTab } from './components/ResumoTab';
import { auth, entrarComGoogle, sairDaConta } from './firebase';
import { Banco, Funcionario } from './models/funcionario';
import {
  apagarTodosFuncionariosFirestore,
  observarFuncionariosFirestore,
  removerFuncionarioFirestore,
  salvarFuncionarioFirestore,
  salvarVariosFuncionariosFirestore,
} from './services/firestoreFuncionarios';

type Aba = 'lista' | 'ponto' | 'resumo';

const ABAS: { id: Aba; label: string }[] = [
  { id: 'lista', label: 'Funcionários' },
  { id: 'ponto', label: 'Folha de ponto' },
  { id: 'resumo', label: 'Resumo da folha' },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [funcionariosLocais, setFuncionariosLocais] = useState<Funcionario[]>(() =>
    Banco.carregar(),
  );
  const [funcionariosNuvem, setFuncionariosNuvem] = useState<Funcionario[]>([]);
  const [carregandoNuvem, setCarregandoNuvem] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [selecionada, setSelecionada] = useState<number | null>(() => {
    const iniciais = Banco.carregar();
    return iniciais.length > 0 ? iniciais[0].matricula : null;
  });
  const [abaAtual, setAbaAtual] = useState<Aba>('lista');
  const [modalApagarAberto, setModalApagarAberto] = useState(false);
  const [bannerSyncOculto, setBannerSyncOculto] = useState(false);
  const [erroAuth, setErroAuth] = useState('');
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  if (firestoreError) {
    throw firestoreError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setBannerSyncOculto(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setFuncionariosNuvem([]);
      setCarregandoNuvem(false);
      return;
    }

    setCarregandoNuvem(true);
    const unsubscribe = observarFuncionariosFirestore(
      user.uid,
      (lista) => {
        setFuncionariosNuvem(lista);
        setCarregandoNuvem(false);
        setSelecionada((prev) => {
          if (prev !== null && lista.some((f) => f.matricula === prev)) return prev;
          return lista.length > 0 ? lista[0].matricula : null;
        });
      },
      (err) => {
        setCarregandoNuvem(false);
        setFirestoreError(err);
      },
    );

    return () => unsubscribe();
  }, [authReady, user]);

  useEffect(() => {
    if (user) return;
    try {
      Banco.salvar(funcionariosLocais);
    } catch {
      // Silencioso caso o armazenamento local esteja indisponível
    }
  }, [funcionariosLocais, user]);

  const funcionarios = user ? funcionariosNuvem : funcionariosLocais;

  const pendentesLocais = user
    ? funcionariosLocais.filter(
        (loc) => !funcionariosNuvem.some((nuv) => nuv.matricula === loc.matricula),
      )
    : [];

  const funcionarioSelecionado =
    funcionarios.find((f) => f.matricula === selecionada) ?? null;

  async function handleEntrar() {
    setErroAuth('');
    try {
      await entrarComGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setErroAuth('Não foi possível entrar com o Google. Tente novamente.');
      }
    }
  }

  async function handleSair() {
    setErroAuth('');
    await sairDaConta();
    setSelecionada(
      funcionariosLocais.length > 0 ? funcionariosLocais[0].matricula : null,
    );
  }

  async function handleSalvar(novo: Funcionario) {
    if (user) {
      setSalvando(true);
      try {
        await salvarFuncionarioFirestore(user.uid, novo);
        setSelecionada(novo.matricula);
      } catch (err) {
        setFirestoreError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setSalvando(false);
      }
      return;
    }

    setFuncionariosLocais((prev) => [...prev, novo]);
    setSelecionada(novo.matricula);
  }

  async function handleRemover(matricula: number) {
    if (user) {
      try {
        await removerFuncionarioFirestore(user.uid, matricula);
        setSelecionada((prev) => (prev === matricula ? null : prev));
      } catch (err) {
        setFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    setFuncionariosLocais((prev) => prev.filter((f) => f.matricula !== matricula));
    setSelecionada((prev) => (prev === matricula ? null : prev));
  }

  async function handleImportar(importados: Funcionario[]) {
    const existentes = new Set(funcionarios.map((f) => f.matricula));
    const novos: Funcionario[] = [];
    let ignorados = 0;

    for (const item of importados) {
      if (existentes.has(item.matricula)) {
        ignorados += 1;
      } else {
        existentes.add(item.matricula);
        novos.push(item);
      }
    }

    if (novos.length > 0) {
      if (user) {
        try {
          await salvarVariosFuncionariosFirestore(user.uid, novos);
          setSelecionada(novos[0].matricula);
        } catch (err) {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      } else {
        setFuncionariosLocais((prev) => [...prev, ...novos]);
        setSelecionada(novos[0].matricula);
      }
    }

    return { adicionados: novos.length, ignorados };
  }

  async function handleSincronizarLocais() {
    if (!user || pendentesLocais.length === 0) return;
    setSalvando(true);
    try {
      await salvarVariosFuncionariosFirestore(user.uid, pendentesLocais);
      setBannerSyncOculto(true);
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setSalvando(false);
    }
  }

  async function handleConfirmarApagarTodos() {
    setModalApagarAberto(false);
    if (user) {
      try {
        await apagarTodosFuncionariosFirestore(
          user.uid,
          funcionariosNuvem.map((f) => f.matricula),
        );
        setSelecionada(null);
      } catch (err) {
        setFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    setFuncionariosLocais([]);
    setSelecionada(null);
  }

  return (
    <div className="min-h-screen bg-[#f6f6f4] text-[#262626]">
      <Header
        user={user}
        authReady={authReady}
        onEntrar={() => void handleEntrar()}
        onSair={() => void handleSair()}
      />

      <div className="max-w-[1200px] mx-auto px-6 pt-6 space-y-3">
        {erroAuth && (
          <div
            role="alert"
            className="bg-[#fbe6e6] text-[#c62828] border border-[#c62828]/35 rounded-[4px] px-4 py-2.5 text-sm font-medium"
          >
            {erroAuth}
          </div>
        )}

        {authReady && !user && (
          <div className="bg-white border border-[#e8e8e4] rounded-[4px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-3 text-sm text-[#262626]">
              <Cloud className="w-4 h-4 text-[#7a5600] shrink-0" aria-hidden="true" />
              <span>
                Modo local ativo. Entre com sua conta Google para salvar e sincronizar a folha no Firebase Firestore.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleEntrar()}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-bold rounded-[4px] border border-[#0d0d0d] bg-[#ffc400] text-[#0d0d0d] hover:bg-[#0d0d0d] hover:text-[#ffc400] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              Entrar com Google
            </button>
          </div>
        )}

        {user && !bannerSyncOculto && pendentesLocais.length > 0 && (
          <div className="bg-[#fff4cc] border border-[#e0a800] rounded-[4px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-[#0d0d0d] font-medium">
              Você tem {pendentesLocais.length}{' '}
              {pendentesLocais.length === 1
                ? 'registro salvo localmente'
                : 'registros salvos localmente'}{' '}
              que ainda não está no Firebase.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={salvando}
                onClick={() => void handleSincronizarLocais()}
                className="px-3.5 py-1.5 text-sm font-bold rounded-[4px] border border-[#0d0d0d] bg-[#0d0d0d] text-[#ffc400] hover:bg-[#262626] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {salvando ? 'Sincronizando...' : 'Enviar para o Firebase'}
              </button>
              <button
                type="button"
                onClick={() => setBannerSyncOculto(true)}
                className="px-3 py-1.5 text-sm font-bold rounded-[4px] border border-[#c9c9c3] bg-white text-[#262626] hover:bg-[#f6f6f4] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                Ignorar
              </button>
            </div>
          </div>
        )}
      </div>

      <main className="max-w-[1200px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
        <CadastroForm
          funcionarios={funcionarios}
          salvando={salvando}
          onSalvar={handleSalvar}
        />

        <div className="min-w-0">
          <HoleriteCard funcionario={funcionarioSelecionado} />

          <section
            className="mt-6 bg-white border border-[#e8e8e4] border-t-4 border-t-[#0d0d0d] rounded-[4px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            aria-label="Funcionários cadastrados"
          >
            <div
              className="flex gap-1 border-b-2 border-[#e8e8e4] mb-4 overflow-x-auto"
              role="tablist"
            >
              {ABAS.map((aba) => {
                const selecionadaAba = abaAtual === aba.id;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    role="tab"
                    aria-selected={selecionadaAba}
                    onClick={() => setAbaAtual(aba.id)}
                    className={`px-3.5 py-2.5 text-[0.95rem] bg-transparent border-0 border-b-4 -mb-[2px] cursor-pointer whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      selecionadaAba
                        ? 'text-[#0d0d0d] font-bold border-b-[#ffc400]'
                        : 'text-[#6f6f69] font-normal border-b-transparent hover:text-[#0d0d0d]'
                    }`}
                  >
                    {aba.label}
                  </button>
                );
              })}
            </div>

            {abaAtual === 'lista' && (
              <div role="tabpanel">
                <FuncionariosTab
                  funcionarios={funcionarios}
                  carregando={carregandoNuvem}
                  selecionada={selecionada}
                  onSelecionar={setSelecionada}
                  onRemover={handleRemover}
                  onImportar={handleImportar}
                  onPedirApagarTodos={() => setModalApagarAberto(true)}
                />
              </div>
            )}

            {abaAtual === 'ponto' && (
              <div role="tabpanel">
                <FolhaPontoTab
                  funcionarios={funcionarios}
                  selecionada={selecionada}
                  onSelecionar={setSelecionada}
                />
              </div>
            )}

            {abaAtual === 'resumo' && (
              <div role="tabpanel">
                <ResumoTab funcionarios={funcionarios} />
              </div>
            )}
          </section>
        </div>
      </main>

      <ConfirmModal
        aberto={modalApagarAberto}
        titulo="Apagar todos os funcionários"
        mensagem="Apagar todos os funcionários salvos? Essa ação não pode ser desfeita."
        textoConfirmar="Apagar todos"
        onConfirmar={() => void handleConfirmarApagarTodos()}
        onCancelar={() => setModalApagarAberto(false)}
      />
    </div>
  );
}
