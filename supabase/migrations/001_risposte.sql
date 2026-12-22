-- Politometro V9: raccolta facoltativa delle risposte, solo con consenso esplicito.
-- Le opinioni politiche sono dati particolari (art. 9 GDPR): niente IP, email, nomi, orari.
create schema if not exists privato;
revoke all on schema privato from public, anon, authenticated;

create table privato.risposte (
  codice_hash text primary key,                    -- impronta del codice di cancellazione, che resta solo all'utente
  giorno date not null default current_date,       -- solo il giorno, non l'ora
  versione text not null,
  consenso text not null,                          -- versione dell'informativa accettata
  risposte jsonb not null,                         -- {id_domanda: 1..5}
  voto text,                                       -- facoltativo: partito dichiarato
  eta text                                         -- facoltativo: fascia d'età
);
alter table privato.risposte enable row level security;  -- nessuna policy: nessuno legge dal sito
create index risposte_giorno on privato.risposte (giorno);

create function public.salva_risposte(p_codice text, p_versione text, p_consenso text, p_risposte jsonb, p_voto text default null, p_eta text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_codice is null or p_codice !~ '^[0-9a-f]{32}$' then raise exception 'codice non valido'; end if;
  if p_versione is distinct from '9.0' or p_consenso is null or p_consenso !~ '^[0-9-]{10}$' then raise exception 'versione non valida'; end if;
  if p_risposte is null or jsonb_typeof(p_risposte) <> 'object' or length(p_risposte::text) > 3000 then raise exception 'risposte non valide'; end if;
  if (select count(*) from jsonb_object_keys(p_risposte)) not between 10 and 64
     or exists (select 1 from jsonb_each(p_risposte) e where e.key !~ '^[a-z]{3}_[a-z_]{2,24}$' or e.value::text !~ '^[1-5]$')
  then raise exception 'risposte non valide'; end if;
  if p_voto is not null and p_voto not in ('FdI','PD','M5S','Lega','FI','FN','AVS','A','IV','+E','NM','PLD','altro','astenuto') then raise exception 'voto non valido'; end if;
  if p_eta is not null and p_eta not in ('18-24','25-34','35-44','45-54','55-64','65+') then raise exception 'eta non valida'; end if;
  -- freno contro gli abusi, senza conservare indirizzi IP
  if (select count(*) from privato.risposte where giorno = current_date) >= 5000 then raise exception 'limite giornaliero raggiunto'; end if;
  insert into privato.risposte (codice_hash, versione, consenso, risposte, voto, eta)
  values (encode(sha256(convert_to(p_codice, 'UTF8')), 'hex'), p_versione, p_consenso, p_risposte, p_voto, p_eta);
end $$;

create function public.elimina_risposte(p_codice text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from privato.risposte where codice_hash = encode(sha256(convert_to(coalesce(p_codice, ''), 'UTF8')), 'hex');
  return found;
end $$;

create function public.stato() returns text language sql stable set search_path = '' as $$ select 'ok' $$;

revoke all on function public.salva_risposte(text,text,text,jsonb,text,text), public.elimina_risposte(text), public.stato() from public, authenticated;
grant execute on function public.salva_risposte(text,text,text,jsonb,text,text), public.elimina_risposte(text), public.stato() to anon;
