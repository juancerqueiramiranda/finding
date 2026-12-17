import { Logo } from "./Logo";

export function SetupNotice() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <Logo size={40} />
      <h1 className="mt-6 font-display text-2xl font-bold">
        Falta conectar o banco de dados
      </h1>
      <p className="mt-3">
        Configure a variável <code>DATABASE_URL</code> com o endereço do
        Postgres e publique de novo. O passo a passo está no README do
        repositório.
      </p>
    </main>
  );
}
