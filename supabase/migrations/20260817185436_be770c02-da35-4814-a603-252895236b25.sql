-- Fotos temporárias de placeholder (substituíveis pelo painel admin)
insert into public.produto_fotos (cor_id, url, ordem) values
('a12424dd-ecd3-43f7-9f68-5f5bc5c4773c','/__l5e/assets-v1/3f8ec052-57d1-4560-b048-91d1caa6679e/derby-preto.jpg',0),
('81e88abd-6c03-4762-838c-685f54e7875c','/__l5e/assets-v1/76289634-e04c-4d71-a4b2-79d755f76558/derby-whisky.jpg',0),
('07d42888-1eeb-4b93-adaf-08d84812982e','/__l5e/assets-v1/4aab00c0-2cd8-4db1-9255-88b6caeea1a5/derby-mouro.jpg',0),
('081e7a17-08bf-4806-b6c1-1910414267b3','/__l5e/assets-v1/b90f5943-7460-44d7-8ec0-27b655d6b812/mocassim-preto.jpg',0),
('597c81f2-319f-447c-9621-9c60fc7917e3','/__l5e/assets-v1/50305575-89b2-4bf1-ae59-9a12f4347d93/mocassim-whisky.jpg',0),
('d7299e1a-431a-4749-8b43-3d9676c5250f','/__l5e/assets-v1/33c20a2c-642b-4fbd-9d03-ab1c15a15711/scarpin-preto.jpg',0),
('1b352644-352e-41f0-bae5-e692fad8f926','/__l5e/assets-v1/275a0653-eafd-4b98-860f-1dbe8b26612f/sapatilha-caramelo.jpg',0);

update public.produtos set ativo = false where categoria = 'infantil';