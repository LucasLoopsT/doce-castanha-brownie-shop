
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f8f6f0] p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-3xl font-bold text-[#244735]">
          Doce Castanha
        </h1>

        <p className="mb-8 text-gray-500">
          Área de acesso administrativo
        </p>

        <form className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              placeholder="seu@email.com"
              className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#244735]"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium">
              Senha
            </label>
            <input
              id="password"
              type="password"
              placeholder="Sua senha"
              className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#244735]"
            />
          </div>

          <button
            type="button"
            className="w-full rounded-lg bg-[#244735] p-3 font-semibold text-white"
          >
            Entrar
          </button>
        </form>

        <Link
          to="/"
          className="mt-6 block text-center text-sm text-[#244735] hover:underline"
        >
          Voltar para a loja
        </Link>
      </div>
    </main>
  );
}
