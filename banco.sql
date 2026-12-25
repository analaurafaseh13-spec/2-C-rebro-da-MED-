create table public.pessoas(
 id uuid primary key default gen_random_uuid(), nome text not null,
 codigo_hash text unique not null, dados jsonb not null default '{}',
 ativo boolean not null default true, atualizado timestamptz not null default now());
alter table public.pessoas enable row level security;
revoke all on public.pessoas from anon, authenticated;

create function public.resumo(c text) returns text language sql immutable set search_path='' as
$$ select encode(sha256(convert_to(upper(trim(c)),'UTF8')),'hex') $$;

create function public.criar_codigo(p_nome text) returns text language plpgsql set search_path='' as $$
declare c text := upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
begin insert into public.pessoas(nome,codigo_hash) values(p_nome,public.resumo(c)); return c; end $$;
revoke execute on function public.criar_codigo(text) from public, anon, authenticated;

create function public.entrar(p_codigo text) returns json language sql security definer set search_path='' as
$$ select json_build_object('id',id,'nome',nome,'dados',dados) from public.pessoas where ativo and codigo_hash=public.resumo(p_codigo) $$;

create function public.salvar(p_codigo text, p_dados jsonb) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if pg_column_size(p_dados) > 200000 then return false; end if;
 update public.pessoas set dados=p_dados, atualizado=now() where ativo and codigo_hash=public.resumo(p_codigo);
 return found;
end $$;
grant execute on function public.entrar(text), public.salvar(text,jsonb) to anon;
