# Finding — design

## Intenção

O Juan vende sites e sistemas para pequenos negócios de Salvador (autoescolas, oficinas, restaurantes, advocacia, odontologia, entre outros). A planilha de prospecção era manual demais. O Finding faz a parte pesada sozinho: encontra os negócios, verifica a presença digital de cada um, junta todas as formas de contato e a localização, e ordena por chance de precisar de um site. A abordagem e a proposta continuam sendo feitas pelo Juan.

## Objetivos

- Buscar negócios por segmento + área (País → Estado → Cidade → Bairro), tanto sob demanda quanto em buscas salvas que rodam sozinhas uma vez por dia.
- Para cada negócio, mostrar: nome, segmento, nota e número de avaliações no Google, endereço com bairro e uma prioridade.
- Mostrar botões que levam direto a cada contato encontrado: WhatsApp, Ligar, E-mail, Instagram, Site, Abrir no Maps e Como chegar. O botão só aparece quando o contato existe.
- Ter um mapa com um pino para cada lead.
- Registrar o status de cada lead (Novo → Contatado → Respondeu → Proposta → Fechado / Perdido) e permitir anotações.
- Nunca mostrar o mesmo negócio duas vezes como novo.

## Fora do escopo

- Escrever ou enviar mensagens automaticamente. A abordagem é do Juan.
- Uso por várias pessoas. O sistema tem só um usuário.
- App de loja. O Finding é só web e funciona no Mac, no Windows e no iPhone (pelo navegador).

## O que tornaria isso um fracasso, mesmo funcionando

- Contatos inventados ou errados. Tudo vem do Google ou do site do próprio negócio, nunca de suposição.
- Cobrança inesperada no Google. As buscas precisam ficar dentro da cota grátis mensal, então o sistema limita quantas faz.
- A chave do Google no GitHub ou no navegador. Ela fica só em variável de ambiente no servidor.

## Restrições

- Gratuito de rodar: plano Hobby da Vercel, Postgres gratuito (Neon pela Vercel) e a cota grátis do Google Places. A busca Text Search Enterprise (que traz telefone e site) tem 1.000 chamadas grátis por mês, e cada chamada devolve até 20 resultados.
- No plano Hobby, o agendamento da Vercel roda no máximo uma vez por dia.
- Os commits ficam só no nome do Juan, sem nenhuma menção ao Claude.

## Abordagens consideradas

1. **Claude fazendo a busca pelo chat, de forma agendada.** Não precisa de código, mas depende do Claude e não vira um sistema do Juan. Descartada para o longo prazo.
2. **Página dentro do Claude (artifact).** Não tem acesso aos dados reais de negócios do Google, então correria o risco de inventar contatos. Descartada.
3. **Site próprio em Next.js na Vercel, usando a API do Google Places (escolhida).** É dele, roda sozinho, sai de graça dentro da cota e serve de projeto de portfólio full stack.

## Como funciona

### Área da busca (pedido do Juan em 14/12)
A busca não fica presa a Salvador. O usuário escolhe a área em níveis, do mais amplo para o mais específico: **País → Estado → Cidade → Bairro**. Cada nível é opcional a partir do país, e a busca usa o nível mais específico preenchido. Isso cobre todos os casos pedidos: um bairro de Salvador, Salvador inteira, uma cidade da Bahia, a Bahia inteira, outro estado, o Brasil inteiro e outros países.
- O padrão é Brasil → BA → Salvador.
- Para o Brasil, estados e cidades vêm da API pública do IBGE, chamada pelo servidor e guardada em cache. Os bairros têm sugestões para Salvador e aceitam texto livre.
- Para outros países, o país vem de uma lista e estado/cidade/bairro são texto livre.
- Limite honesto: o Google devolve no máximo 60 resultados por consulta. Em área grande (estado, país), a tela avisa que o resultado é uma amostra e sugere salvar buscas por cidade.

### Busca
A Places API (New) Text Search é chamada com a consulta `"<segmento> em <área>"`, onde a área é montada do específico para o amplo (por exemplo, `"oficina mecânica em Itapuã, Salvador, BA, Brasil"` ou `"oficina mecânica em Bahia, Brasil"`) e uma field mask com: id, displayName, formattedAddress, addressComponents, location, nationalPhoneNumber, internationalPhoneNumber, websiteUri, rating, userRatingCount, googleMapsUri, primaryTypeDisplayName e businessStatus. O sistema segue até 3 páginas (60 resultados) e ignora negócios fechados permanentemente. Cada negócio é gravado (upsert) pelo id do Google. Os que já existiam não voltam como novos.

### Enriquecimento
Quando o negócio tem site, o servidor busca a página inicial (com limite de 8 s) e registra:
- se ela respondeu e se usa https;
- se tem meta viewport (sinal de que funciona no celular);
- os e-mails encontrados (em `mailto:` ou no texto);
- o link do Instagram e o do Facebook.

A situação do site fica como: `sem_site`, `quebrado`, `nao_mobile` ou `ok`.

### Contatos
- **WhatsApp:** aparece quando o número é celular brasileiro (DDD + 9 dígitos começando com 9) e leva para `https://wa.me/55<DDD><número>`.
- **Ligar:** `tel:` para qualquer número.
- **E-mail:** `mailto:`.
- **Instagram e site:** link direto.
- **Abrir no Maps:** usa o `googleMapsUri`.
- **Como chegar:** `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>&destination_place_id=<id>`.

### Prioridade
A nota começa em 0 e soma assim:
- sem site: +50; site quebrado: +35; site sem versão mobile: +25; site sem https: +10;
- nota no Google ≥ 4,5: +10;
- avaliações ≥ 50: +10 (≥ 200: +15 no lugar);
- tem celular (WhatsApp): +10.

Faixas: Alta ≥ 60, Média 35–59, Baixa < 35.

### Telas
- **Login:** senha única, definida em uma variável de ambiente.
- **Leads:** barra de busca (segmento + bairro) e filtros (status, prioridade, segmento, bairro). Cartões ordenados por prioridade e, ao lado, um mapa com os pinos (Leaflet + OpenStreetMap). No celular, o mapa vira uma aba.
- **Cartão:** o que já foi descrito acima, mais o status (seletor) e as anotações (salvas automaticamente).
- **Buscas salvas:** lista de pares segmento + área, que podem ser ligados ou desligados.
- Identidade: nome "Finding" com o ícone de lupa.

### Execução agendada
A Vercel chama `/api/cron` uma vez por dia, protegida pelo `CRON_SECRET`. A rota roda as buscas salvas que estão ativas e depois enriquece os leads ainda pendentes em lotes. Há um teto de buscas por mês, configurável e por padrão 800, contado no banco, para nunca passar da cota grátis.

## Técnica (decisões do Claude, aceitas pelo Juan em linhas gerais)

- Next.js (App Router) + TypeScript + Tailwind, com deploy na Vercel.
- Postgres (Neon) com Drizzle ORM.
- Sessão por cookie assinado (jose). A senha fica em `APP_PASSWORD`.
- Variáveis de ambiente: `DATABASE_URL`, `GOOGLE_PLACES_API_KEY`, `APP_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`.
- Testes com Vitest para a lógica pura: prioridade, telefones/WhatsApp, extração de contatos do HTML e montagem dos links.
- Sem a chave do Google, o sistema funciona em modo de demonstração, com dados de exemplo claramente marcados, para dar para testar a interface antes de a chave existir.

## Fica a critério de quem constrói

O visual em detalhe, a lista inicial de segmentos e bairros sugeridos e o tamanho dos lotes de enriquecimento.
