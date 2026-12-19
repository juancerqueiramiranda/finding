# Finding

Ferramenta pessoal de prospecção, de uso de uma pessoa só. A entrada é protegida por uma senha única. O Finding encontra negócios por segmento e área (país, estado, cidade ou bairro), vê se eles têm site e se o site funciona, junta todos os contatos (WhatsApp, telefone, e-mail, Instagram, site) e a localização, e ordena tudo pela chance de o negócio precisar de um site.

## O que ele faz

- **Busca** negócios reais por ramo + área. Sem chave, usa o OpenStreetMap (grátis). Com a chave do Google, usa o Google Places, que tem mais negócios e traz nota e avaliações.
- **Analisa o site** de cada negócio: se abre, se usa https, se funciona no celular e quais e-mails e redes sociais aparecem nele.
- **Calcula a prioridade**: alta, média ou baixa. Não ter site é o que mais pesa.
- **Mostra botões de contato** que levam direto ao WhatsApp, à ligação, ao e-mail, ao Instagram, ao site, ao Google Maps e à rota até o local.
- **Acompanha cada lead** por status (Novo, Contatado, Respondeu, Proposta enviada, Fechado, Perdido) e anotações.
- **Busca automática:** toda manhã (7h) repete as buscas salvas e analisa os sites que ainda faltam. O botão "Buscar agora" roda uma busca salva na hora, sem esperar o dia seguinte.

Sem a chave do Google, o Finding busca no OpenStreetMap: os dados são reais, mas nem todo negócio está cadastrado lá, e nem sempre tem telefone ou site.

## Tecnologias

Next.js 15 (App Router) + TypeScript + Tailwind, Postgres com Drizzle ORM, Vitest nos testes. Hospedagem na Vercel.

## Variáveis de ambiente

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Endereço do Postgres (Neon pela Vercel, por exemplo) |
| `APP_PASSWORD` | Senha para entrar no Finding |
| `SESSION_SECRET` | Texto aleatório longo, usado para manter você conectado |
| `CRON_SECRET` | Texto aleatório usado pela Vercel para chamar a busca diária |
| `GOOGLE_PLACES_API_KEY` | Chave da API do Google Places. Sem ela, o Finding busca no OpenStreetMap |
| `MONTHLY_SEARCH_LIMIT` | Opcional. Máximo de chamadas ao Google por mês (padrão: 800) |

Para gerar um segredo: `openssl rand -base64 32`.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # e preencha os valores
npm run dev
```

Os testes rodam com `npm test`. Eles usam um Postgres em memória, então não precisam de banco configurado.

As migrações do banco rodam sozinhas no `npm run build`. Para aplicar sem fazer o build, rode `node scripts/migrate.mjs`.

## Como criar a chave do Google

1. Entre no [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto (por exemplo, "finding").
2. Em **Faturamento**, vincule uma conta de faturamento. O Google exige um cartão, mas o uso do Finding fica dentro da cota grátis mensal.
3. Em **APIs e serviços → Biblioteca**, ative a **Places API (New)**.
4. Em **APIs e serviços → Credenciais**, crie uma **chave de API**. Depois, em "Restrições de API", deixe só a **Places API (New)**.
5. Em **APIs e serviços → Places API (New) → Cotas**, limite o pedido "Text Search" a uns 30 por dia. É uma segunda trava contra cobrança, além do limite do próprio Finding.
6. Na Vercel, em **Settings → Environment Variables**, adicione a chave em `GOOGLE_PLACES_API_KEY` e faça um novo deploy.

A chave nunca vai para o navegador nem para o repositório. Ela só existe no servidor.

## Custos

- **Google:** a busca com telefone e site é do tipo "Text Search Enterprise", que tem 1.000 chamadas grátis por mês. Cada chamada traz até 20 negócios. O Finding para em 800 chamadas por mês, por padrão.
- **Vercel (Hobby) e Neon (plano grátis):** sem custo para esse uso. No plano Hobby, a busca automática roda uma vez por dia.
