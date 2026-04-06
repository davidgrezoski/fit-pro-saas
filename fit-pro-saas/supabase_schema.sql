-- Supabase SQL Schema for FitPro SaaS

-- 1. Tabela de Usuários (Clients e Affiliates)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'client', -- 'client', 'affiliate', 'admin'
    age INTEGER,
    weight NUMERIC,
    height NUMERIC,
    sex TEXT,
    activity TEXT,
    goal TEXT,
    nutrition JSONB,
    custom_workout JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilita Segurança a Nível de Linha (RLS) para profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuários podem ver o próprio perfil" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Usuários podem atualizar o próprio perfil" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 2. Tabela de Log de Dieta Diária
CREATE TABLE public.diet_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    food_name TEXT,
    quantity NUMERIC,
    protein NUMERIC,
    carbs NUMERIC,
    fat NUMERIC,
    calories NUMERIC,
    logged_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.diet_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuários controlam própria dieta" ON public.diet_logs FOR ALL USING (auth.uid() = user_id);

-- 3. Tabela de Progresso Diário (Água, Pontos de Gamificação)
CREATE TABLE public.daily_progress (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    log_date  DATE DEFAULT CURRENT_DATE,
    water_ml INTEGER DEFAULT 0,
    fit_points INTEGER DEFAULT 0,
    UNIQUE(user_id, log_date)
);

ALTER TABLE public.daily_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuários controlam progresso diário" ON public.daily_progress FOR ALL USING (auth.uid() = user_id);

-- GATILHO COMUM AUTH -> PERFIS:
create function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', 'Usuário'), new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
