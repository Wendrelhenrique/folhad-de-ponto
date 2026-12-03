import { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';

interface HeaderProps {
  user: User | null;
  authReady: boolean;
  onEntrar: () => void;
  onSair: () => void;
}

export function Header({ user, authReady, onEntrar, onSair }: HeaderProps) {
  const [logoErro, setLogoErro] = useState(false);

  return (
    <header className="bg-[#0d0d0d] text-white border-b-[5px] border-[#ffc400]">
      <div className="max-w-[1200px] mx-auto px-6 py-[18px] flex items-center justify-between gap-7 flex-wrap">
        <div className="flex items-center gap-7 flex-wrap">
          <div className="bg-white rounded-[4px] px-[18px] py-[10px] flex items-center shadow-[0_0_0_3px_#ffc400] shrink-0">
            {!logoErro ? (
              <img
                src="/src/assets/images/folhapro_logo.png"
                alt="FolhaPro — Controle de salários simplificado"
                className="block h-[96px] sm:h-[116px] w-auto object-contain"
                referrerPolicy="no-referrer"
                onError={() => setLogoErro(true)}
              />
            ) : (
              <span className="text-[#0d0d0d] font-bold text-2xl tracking-tight whitespace-nowrap px-2 py-6">
                FolhaPro
              </span>
            )}
          </div>

          <div className="border-l border-white/20 pl-[22px]">
            <p className="m-0 mb-1 text-[#ffc400] text-xs font-bold tracking-[0.14em] uppercase">
              FolhaPro
            </p>
            <h1 className="m-0 text-[1.75rem] font-bold tracking-[-0.01em] text-white leading-tight [text-wrap:balance]">
              Sistema de Funcionários
            </h1>
            <p className="m-0 mt-1 text-[#c9c9c3] text-[0.95rem]">
              Cadastro, folha de ponto e resumo da folha
            </p>
          </div>
        </div>

        {authReady && (
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            {user ? (
              <>
                <div className="text-right hidden sm:block">
                  <p className="m-0 text-sm font-semibold text-white leading-tight">
                    {user.displayName || 'Usuário conectado'}
                  </p>
                  <p className="m-0 text-xs text-[#c9c9c3]">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onSair}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-[4px] border border-[#c9c9c3]/40 bg-[#1c1c1c] text-white hover:border-[#ffc400] hover:text-[#ffc400] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Sair
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onEntrar}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-[4px] border border-[#0d0d0d] bg-[#ffc400] text-[#0d0d0d] hover:bg-white hover:text-[#0d0d0d] cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                Entrar com Google
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
