# CHEGA MAIS DELIVERY — layout inicial

Projeto de interface em Next.js + TypeScript para a página inicial do Chega Mais Delivery.

## Configuração definida
- Identidade visual: rosa pink e branco
- Modelo: marketplace com vários estabelecimentos
- Região inicial: Pedro Canário – ES e região
- Formas de pagamento planejadas: Pix, dinheiro e cartão

## Executar
1. Instale Node.js.
2. Na pasta do projeto, execute `npm install`.
3. Execute `npm run dev`.
4. Abra `http://localhost:3000`.

## Importante
Este pacote contém o layout inicial responsivo da página inicial. Login real, banco de dados, pagamentos, cadastro de lojas/entregadores, pedidos e painel administrativo ainda precisam ser implementados e conectados a serviços/backend.

## Orientação para o Claude
Leia o projeto inteiro e continue o desenvolvimento sem descaracterizar o visual. Implemente a plataforma completa com áreas de cliente, estabelecimento, entregador e administrador; autenticação segura; banco de dados; catálogo; carrinho; cálculo de entrega; pedidos em tempo real; pagamentos via Pix/cartão/dinheiro; notificações; permissões por perfil; validações; e instruções de deploy na Vercel. Não invente credenciais ou chaves: use variáveis de ambiente e explique como configurá-las.

## Etapa 1: configuração (substitui as notas acima sobre login e banco)
1. Crie um projeto no Supabase e rode `supabase/01_base.sql` no SQL Editor.
2. Copie `.env.example` para `.env.local` e preencha (Project Settings > API). Na Vercel, cadastre as mesmas variáveis.
3. Em Authentication > URL Configuration, defina o Site URL e libere `/redefinir-senha`.
4. `npm install && npm run build`.
5. Aprovação de loja, por enquanto: marque `aprovado` no Table Editor.

Próximas etapas: painel da loja e fotos; carrinho e pedidos; entregadores; administrador; pagamentos.

## Etapa 2
Rode `supabase/02_loja.sql` depois do 01. Painel em `/loja`.

## Etapa 3
Rode `supabase/03_pedidos.sql`. Taxa de entrega: tabela `config` (400 = R$ 4,00).

## Etapa 4
Rode `supabase/04_entregador_admin.sql`. Para virar administrador:
`update profiles set papel='admin' where id=(select id from auth.users where email='SEU_EMAIL');`

## Etapa 5: Pix (AbacatePay)
1. Rode `supabase/05_pix.sql`.
2. Defina `SUPABASE_SERVICE_ROLE_KEY` e `ABACATEPAY_API_KEY` (secretas, sem NEXT_PUBLIC).
3. Na AbacatePay, crie um webhook v2, evento `transparent.completed`, para `https://SEU-SITE/api/pix/webhook`.
4. Teste primeiro com a chave de Modo Teste.

## Etapa 6: comissão
Rode `supabase/06_comissao.sql`. 10% sobre os produtos (tabela `config`). Relatório em `/admin/repasses`.

## Etapa 7
Rode `supabase/07_motoboy_proprio.sql`. A loja escolhe no painel se usa motoboy próprio.
