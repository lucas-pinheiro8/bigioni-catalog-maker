ALTER TABLE public.produtos ADD COLUMN IF NOT EXISTS linha text NOT NULL DEFAULT 'Social';
UPDATE public.produtos SET linha = 'Social' WHERE linha IS NULL OR linha = '';
ALTER TABLE public.produtos DROP COLUMN IF EXISTS nome;
ALTER TABLE public.produtos DROP COLUMN IF EXISTS categoria;