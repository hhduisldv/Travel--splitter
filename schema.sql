-- ======= Travel Splitter Supabase Schema =======

-- 1. 用户表 (Users) - 适配我们的无密码昵称/ID 简易登录体系
CREATE TABLE IF NOT EXISTS public.users (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nickname text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. 旅行组 (Trips)
CREATE TABLE IF NOT EXISTS public.trips (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  invite_code text UNIQUE NOT NULL, -- 6位全大写邀请码
  created_by uuid REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. 旅行团成员关系 (Trip Members)
CREATE TABLE IF NOT EXISTS public.trip_members (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id uuid REFERENCES public.trips(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  role text DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(trip_id, user_id) -- 每个人在同一个旅行团里只能存在一次
);

-- 4. 消费流水账单 (Expenses)
CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id uuid REFERENCES public.trips(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  paid_by uuid REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. 账单平摊关系 (Expense Splits)
-- 记录某笔消费具体都有谁参与了平摊，平摊的金额是多少
CREATE TABLE IF NOT EXISTS public.expense_splits (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  expense_id uuid REFERENCES public.expenses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  amount_owed numeric(10,2) NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(expense_id, user_id)
);

-- 开启简易的 RLS (由于我们 MVP 用简单昵称验证，暂且放开所有访问权限供快速调通)
-- 若要生产环境使用，请将其改为基于真正的 auth.uid() 的策略。
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-write for MVP users" ON public.users FOR ALL USING (true);
CREATE POLICY "Allow public read-write for MVP trips" ON public.trips FOR ALL USING (true);
CREATE POLICY "Allow public read-write for MVP trip_members" ON public.trip_members FOR ALL USING (true);
CREATE POLICY "Allow public read-write for MVP expenses" ON public.expenses FOR ALL USING (true);
CREATE POLICY "Allow public read-write for MVP expense_splits" ON public.expense_splits FOR ALL USING (true);
