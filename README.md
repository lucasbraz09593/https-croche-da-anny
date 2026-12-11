# Crochê da Anny

Vitrine responsiva para apresentar peças de crochê feitas à mão. Abra `index.html`
no navegador para visualizar o site; não é necessário instalar dependências.

## Área da artesã

Use o botão **Área da artesã** para entrar e cadastrar peças com nome, categoria,
preço, descrição e foto. No modo local, o acesso de demonstração é:

- E-mail: `admin@crochedaanny.com`
- Senha: `croche123`

Sem configurar o Supabase, os produtos e as fotos ficam no armazenamento local
do navegador e não são compartilhados com os visitantes. Configure o backend
abaixo para publicar as alterações para todos.

## Configurar sincronização com Supabase

1. No SQL Editor do projeto Supabase, execute:

   ```sql
   create table if not exists public.products (
     id uuid primary key,
     name text not null,
     category text not null,
     price numeric(10, 2) not null check (price > 0),
     description text not null default '',
     image text not null,
     badge text not null default 'Feito à mão',
     created_at timestamptz not null default now()
   );

   alter table public.products enable row level security;
   grant select on public.products to anon, authenticated;
   grant insert, update, delete on public.products to authenticated;

   drop policy if exists "Public can read products" on public.products;
   drop policy if exists "Authenticated users can add products" on public.products;
   drop policy if exists "Authenticated users can update products" on public.products;
   drop policy if exists "Authenticated users can delete products" on public.products;
   create policy "Public can read products"
     on public.products for select to anon, authenticated using (true);
   create policy "Authenticated users can add products"
     on public.products for insert to authenticated with check (true);
   create policy "Authenticated users can update products"
     on public.products for update to authenticated using (true) with check (true);
   create policy "Authenticated users can delete products"
     on public.products for delete to authenticated using (true);

   insert into storage.buckets (id, name, public)
   values ('product-images', 'product-images', true)
   on conflict (id) do update set public = true;

   drop policy if exists "Public can view product images" on storage.objects;
   drop policy if exists "Authenticated users can upload product images" on storage.objects;
   drop policy if exists "Authenticated users can update product images" on storage.objects;
   drop policy if exists "Authenticated users can delete product images" on storage.objects;
   create policy "Public can view product images"
     on storage.objects for select to public
     using (bucket_id = 'product-images');
   create policy "Authenticated users can upload product images"
     on storage.objects for insert to authenticated
     with check (bucket_id = 'product-images');
   create policy "Authenticated users can update product images"
     on storage.objects for update to authenticated
     using (bucket_id = 'product-images')
     with check (bucket_id = 'product-images');
   create policy "Authenticated users can delete product images"
     on storage.objects for delete to authenticated
     using (bucket_id = 'product-images');
   ```

2. Desative o cadastro público de usuários nas configurações de autenticação
   do Supabase e crie uma conta para a artesã em **Authentication → Users**.
   Não use as credenciais de demonstração em uma loja publicada; elas só servem
   para o modo local.
3. Em **Project Settings → API**, copie a Project URL e a chave pública
   `anon`/`publishable`. Preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` no início
   de `app.js`. A chave pública pode ficar no frontend; nunca coloque a chave
   `service_role` no site.
4. Publique novamente o site. A vitrine passa a carregar os produtos do banco,
   e a área da artesã usa o login Supabase para adicionar peças, trocar fotos e
   remover produtos. As imagens são reduzidas e armazenadas no bucket público
   `product-images`.

O conteúdo já salvo no `localStorage` de um navegador não é transferido
automaticamente para o Supabase; mantenha uma cópia antes de limpar os dados do
navegador e recadastre as peças na vitrine compartilhada.

O link do WhatsApp está configurado para o número comercial informado. Atualize
também as fotos e informações dos produtos de exemplo antes de publicar.
