-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Charities Table
CREATE TABLE public.charities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    minimum_contribution_percent INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Profiles Table (Extends auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT DEFAULT 'subscriber', -- 'subscriber' or 'admin'
    subscription_status TEXT DEFAULT 'inactive', -- 'active', 'inactive', 'canceled'
    stripe_customer_id TEXT,
    charity_id UUID REFERENCES public.charities(id),
    charity_contribution_percentage INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Scores Table
CREATE TABLE public.scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    score INTEGER CHECK (score >= 1 AND score <= 45),
    date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, date) -- Only one score per date per user
);

-- Draws Table
CREATE TABLE public.draws (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'completed'
    total_pool DECIMAL(10, 2) DEFAULT 0.00,
    jackpot_carried_forward DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(month, year)
);

-- Winners Table
CREATE TABLE public.winners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    draw_id UUID REFERENCES public.draws(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    match_type INTEGER CHECK (match_type IN (3, 4, 5)),
    prize_amount DECIMAL(10, 2) NOT NULL,
    proof_url TEXT,
    verification_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'paid'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Function to limit to last 5 scores
CREATE OR REPLACE FUNCTION enforce_last_5_scores()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete older scores beyond the latest 5
    DELETE FROM public.scores
    WHERE id IN (
        SELECT id
        FROM public.scores
        WHERE user_id = NEW.user_id
        ORDER BY date DESC, created_at DESC
        OFFSET 5
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for score limit
CREATE TRIGGER trigger_enforce_last_5_scores
AFTER INSERT ON public.scores
FOR EACH ROW
EXECUTE FUNCTION enforce_last_5_scores();

-- RLS (Row Level Security) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.charities ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read and update their own profile
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Scores: Users can read, insert, delete their own scores
CREATE POLICY "Users can view own scores" ON public.scores FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own scores" ON public.scores FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own scores" ON public.scores FOR DELETE USING (auth.uid() = user_id);

-- Charities: Anyone can read
CREATE POLICY "Anyone can view charities" ON public.charities FOR SELECT USING (true);
