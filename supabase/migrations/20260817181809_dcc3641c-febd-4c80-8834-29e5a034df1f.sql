CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referencia text NOT NULL UNIQUE,
  nome text NOT NULL,
  categoria text NOT NULL DEFAULT 'masculino',
  couro text NOT NULL DEFAULT 'NATURALI',
  solado text NOT NULL DEFAULT '',
  tamanho_min integer NOT NULL DEFAULT 37,
  tamanho_max integer NOT NULL DEFAULT 44,
  preco numeric(10,2) NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.produto_cores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  nome text NOT NULL,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.produto_fotos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cor_id uuid NOT NULL REFERENCES public.produto_cores(id) ON DELETE CASCADE,
  url text NOT NULL,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_cores_produto ON public.produto_cores(produto_id);
CREATE INDEX idx_fotos_cor ON public.produto_fotos(cor_id);

GRANT SELECT ON public.produtos TO anon, authenticated;
GRANT SELECT ON public.produto_cores TO anon, authenticated;
GRANT SELECT ON public.produto_fotos TO anon, authenticated;
GRANT ALL ON public.produtos TO service_role;
GRANT ALL ON public.produto_cores TO service_role;
GRANT ALL ON public.produto_fotos TO service_role;

ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produto_cores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produto_fotos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Catalogo publico produtos" ON public.produtos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Catalogo publico cores" ON public.produto_cores FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Catalogo publico fotos" ON public.produto_fotos FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER produtos_updated_at BEFORE UPDATE ON public.produtos
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Produtos de exemplo
WITH p AS (
  INSERT INTO public.produtos (referencia, nome, categoria, couro, solado, tamanho_min, tamanho_max, preco) VALUES
    ('2708', 'Derby Clássico', 'masculino', 'NATURALI', 'BRAGA INJ', 37, 44, 199.90),
    ('2027', 'Mocassim Turim', 'masculino', 'NATURALI', 'TURIM', 37, 44, 174.90),
    ('3952', 'Scarpin Vicenza', 'feminino', 'NATURALI', 'VICENZA', 34, 39, 126.90),
    ('4701', 'Sapatilha Oregon', 'feminino', 'NATURALI', 'OREGON', 34, 39, 119.90),
    ('10656', 'Colegial Lorenzo', 'infantil', 'NATURALI', 'LORENZO', 26, 34, 141.90)
  RETURNING id, referencia
), c AS (
  INSERT INTO public.produto_cores (produto_id, nome, ordem)
  SELECT p.id, v.nome, v.ordem FROM p JOIN (VALUES
    ('2708','PRETO',0),('2708','WHISKY',1),('2708','MOURO',2),
    ('2027','PRETO',0),('2027','WHISKY',1),
    ('3952','PRETO',0),
    ('4701','CARAMELO',0),
    ('10656','MARROM',0),('10656','PRETO',1)
  ) AS v(ref, nome, ordem) ON v.ref = p.referencia
  RETURNING id, produto_id, nome
)
INSERT INTO public.produto_fotos (cor_id, url, ordem)
SELECT c.id, f.url, 0
FROM c
JOIN public.produtos pr ON pr.id = c.produto_id
JOIN (VALUES
  ('2708','PRETO','/__l5e/assets-v1/f4fd1662-947e-4c27-884e-48dd0cbcb444/derby-preto.jpg'),
  ('2708','WHISKY','/__l5e/assets-v1/43d775e8-71dc-4ad7-8ac3-d999f5a0213c/derby-whisky.jpg'),
  ('2708','MOURO','/__l5e/assets-v1/607a4b4e-3f9f-4984-b0a4-90282aeeb701/derby-mouro.jpg'),
  ('2027','PRETO','/__l5e/assets-v1/b6832052-672f-42b1-b296-bec4caf1897d/mocassim-preto.jpg'),
  ('2027','WHISKY','/__l5e/assets-v1/91d86227-7859-45ad-927b-811822cea4e7/mocassim-whisky.jpg'),
  ('3952','PRETO','/__l5e/assets-v1/f474e6c0-4d1c-417f-a0a2-4daf20ae820f/scarpin-preto.jpg'),
  ('4701','CARAMELO','/__l5e/assets-v1/6f5e3189-ade3-4415-a627-9b3f033211d2/sapatilha-caramelo.jpg'),
  ('10656','MARROM','/__l5e/assets-v1/2315a1ba-899e-40d1-b558-a87958f97506/infantil-marrom.jpg'),
  ('10656','PRETO','/__l5e/assets-v1/da50e753-af64-42dc-9243-54ecc220df53/infantil-preto.jpg')
) AS f(ref, cor, url) ON f.ref = pr.referencia AND f.cor = c.nome;